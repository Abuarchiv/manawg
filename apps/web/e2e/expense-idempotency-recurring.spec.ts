// Recurring-template expense retries: key, due date and splits across refreshes, replays and offline queueing.
// Why: a recurring expense must be booked once per period even when the network response is lost.

import { expect, type Page, test } from '@playwright/test';
import {
	API,
	expectOfflineAutoSyncBackoff,
	expense,
	mockReads,
	queuedActionCount,
	type RequestAttempt,
	recordAttempt,
	recurringExpense,
	sendQueueIfStillPending,
} from './support/expense-idempotency';
import {
	dismissOnboarding,
	FIXTURE_WG,
	navigateToFeature,
	reportDataChangedOnEveryPoll,
	setupMember,
	skipUnlessFixtures,
} from './support/helpers';

skipUnlessFixtures();

async function queuedRecurringExpenseCount(page: Page): Promise<number> {
	return page.evaluate(() => {
		const queue = JSON.parse(localStorage.getItem('manawg:offline-actions') ?? '[]');
		return queue.filter(
			(action: {
				type?: string;
				payload?: { recurringExpenseId?: string; expectedRecurringNextDueAt?: string };
			}) =>
				action.type === 'expense.create' &&
				action.payload?.recurringExpenseId === 'recurring-rent' &&
				action.payload.expectedRecurringNextDueAt === '2020-01-01T00:00:00.000Z',
		).length;
	});
}

test('an expense that repeats queues its unanswered fixed cost once and replays it with the original key', async ({
	page,
}) => {
	await setupMember(page);
	const members = [
		{ id: FIXTURE_WG.memberId, name: 'Alexandra Beispiel', color: null, active: true },
		{ id: FIXTURE_WG.id, name: 'Max Mustermann', color: null, active: true },
	];
	await page.route(`**${API}/members`, (route) =>
		route.fulfill({ json: { members, viewerIsAdmin: false } }),
	);
	const savedExpense = { ...expense('saved-expense', 'Internet'), amountCents: 1201 };
	const expenseAttempts: RequestAttempt[] = [];
	let committedTemplate: ReturnType<typeof recurringExpense> | null = null;
	const readExpenses = () => (expenseAttempts.length > 0 ? [savedExpense] : []);
	const readRecurring = () => (committedTemplate ? [committedTemplate] : []);
	await mockReads(page, [], readExpenses, readRecurring);
	await page.route(`**${API}/expenses`, async (route) => {
		if (route.request().method() !== 'POST') return route.fallback();
		expenseAttempts.push(recordAttempt(route));
		return route.fulfill({ json: { expense: savedExpense, warning: null } });
	});
	const attempts: RequestAttempt[] = [];
	await page.route(`**${API}/recurring-expenses`, async (route) => {
		if (route.request().method() !== 'POST') return route.fallback();
		const attempt = recordAttempt(route);
		attempts.push(attempt);
		await page.evaluate(() => {
			Object.defineProperty(navigator, 'onLine', { configurable: true, get: () => false });
		});
		const body = attempt.body as {
			nextDueAt: string;
			splits: Array<{ debtorMemberId: string; amountCents: number }>;
		};
		committedTemplate = {
			...recurringExpense({
				description: 'Internet',
				amountCents: 1201,
				nextDueAt: body.nextDueAt,
			}),
			splits: body.splits,
		};
		return route.fulfill({
			status: 200,
			headers: { 'content-type': 'application/json' },
			body: '{"recurringExpense":',
		});
	});

	await navigateToFeature(page, `/wg/${FIXTURE_WG.shareCode}/expenses?new=1&filter=recurring`);
	await dismissOnboarding(page);
	const form = page.getByRole('dialog');
	await form.getByLabel('Beschreibung').fill('Internet');
	await form.getByLabel('Betrag').fill('12,01');
	await form.getByLabel('Wiederholen').selectOption('1');
	await expect(
		form.getByText(/von selbst wieder ein und steht dann unter Fixkosten/),
	).toBeVisible();
	await form.getByRole('button', { name: 'Ausgabe speichern' }).click();
	await expect(form).toBeHidden();
	await expect.poll(() => queuedActionCount(page, 'recurring.create')).toBe(1);
	// Nothing says that it is among the fixed costs before the server has confirmed it.
	await expect(page.getByText(/Steht jetzt auch unter Fixkosten/)).toHaveCount(0);

	expect(expenseAttempts).toHaveLength(1);
	// The app may send it again by itself at once, but never as a second fixed cost.
	expect(new Set(attempts.map(({ key }) => key)).size).toBe(1);
	attempts.length = 1;
	// Such a try starts a waiting time, which the second page would have to sit out.
	await page.evaluate(() => {
		const queue = JSON.parse(localStorage.getItem('manawg:offline-actions') ?? '[]');
		const fresh = queue.map((action: object) => ({ ...action, attempts: 0, lastAttemptAt: null }));
		localStorage.setItem('manawg:offline-actions', JSON.stringify(fresh));
	});
	const originalBody = attempts[0]?.body as {
		amountCents: number;
		intervalMonths: number;
		splits: Array<{ debtorMemberId: string; amountCents: number }>;
	};
	expect(originalBody).toMatchObject({ amountCents: 1201, intervalMonths: 1 });
	expect(expenseAttempts[0]?.body).toMatchObject({ splits: originalBody.splits });
	expect(originalBody.splits.map((split) => split.amountCents).sort()).toEqual([600, 601]);

	const replayPage = await page.context().newPage();
	await replayPage.addInitScript(() => {
		Object.defineProperty(navigator, 'onLine', { configurable: true, get: () => false });
	});
	await mockReads(replayPage, [], readExpenses, readRecurring);
	await replayPage.route(`**${API}/members`, (route) =>
		route.fulfill({ json: { members, viewerIsAdmin: false } }),
	);
	let replayEnabled = false;
	const blockedAttempts: RequestAttempt[] = [];
	await replayPage.route(`**${API}/recurring-expenses`, async (route) => {
		if (route.request().method() !== 'POST') return route.fallback();
		if (!replayEnabled) {
			blockedAttempts.push(recordAttempt(route));
			return route.abort();
		}
		attempts.push(recordAttempt(route));
		return route.fulfill({ json: { recurringExpense: committedTemplate } });
	});
	await navigateToFeature(replayPage, `/wg/${FIXTURE_WG.shareCode}/expenses?filter=recurring`);
	await dismissOnboarding(replayPage);
	await expectOfflineAutoSyncBackoff(
		replayPage,
		'recurring.create',
		blockedAttempts,
		attempts[0]?.key ?? null,
	);
	await expect(replayPage.locator('[data-offline-banner]')).toContainText('1 Änderung wartet');

	replayEnabled = true;
	await sendQueueIfStillPending(replayPage, () =>
		queuedActionCount(replayPage, 'recurring.create'),
	);
	await expect.poll(() => attempts.length).toBe(2);
	await expect.poll(() => queuedActionCount(replayPage, 'recurring.create')).toBe(0);
	expect(attempts).toHaveLength(2);
	expect(attempts[0]?.key).toBeTruthy();
	expect(attempts[1]?.key).toBe(attempts[0]?.key);
	expect(attempts[1]?.body).toEqual(attempts[0]?.body);
	expect(expenseAttempts).toHaveLength(1);
});

test('creating an expense from a recurring template reuses its key after a server error', async ({
	page,
}) => {
	await setupMember(page);
	await reportDataChangedOnEveryPoll(page, `/api/wg/${FIXTURE_WG.shareCode}`);
	const expectedRecurringNextDueAt = '2026-09-01T00:00:00.000Z';
	let currentTemplate = recurringExpense({ nextDueAt: expectedRecurringNextDueAt });
	let serverCommitted = false;
	let refreshedTemplate = false;
	await mockReads(
		page,
		[currentTemplate],
		() => (serverCommitted ? [expense('committed-recurring-expense', 'Miete')] : []),
		() => {
			if (serverCommitted) refreshedTemplate = true;
			return [currentTemplate];
		},
	);
	const attempts: RequestAttempt[] = [];
	await page.route(`**${API}/expenses`, async (route) => {
		if (route.request().method() !== 'POST') return route.fallback();
		attempts.push(recordAttempt(route));
		if (attempts.length === 1) {
			serverCommitted = true;
			currentTemplate = recurringExpense({ nextDueAt: '2026-09-24T00:00:00.000Z' });
			return route.fulfill({ status: 500, json: { error: 'temporarily_unavailable' } });
		}
		return route.fulfill({
			json: { expense: expense('created-recurring-expense', 'Miete'), warning: null },
		});
	});

	await navigateToFeature(page, `/wg/${FIXTURE_WG.shareCode}/expenses?filter=recurring`);
	await dismissOnboarding(page);
	const create = page.getByRole('button', { name: 'Erfassen: Miete' });
	await create.click();
	await expect.poll(() => attempts.length).toBe(1);
	await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
	await expect.poll(() => refreshedTemplate).toBe(true);
	await expect(create).toBeVisible();
	await create.click();
	await expect.poll(() => attempts.length).toBe(2);

	expect(attempts[0]?.key).toBeTruthy();
	expect(attempts[1]?.key).toBe(attempts[0]?.key);
	expect(attempts[0]?.body).toMatchObject({
		recurringExpenseId: 'recurring-rent',
		expectedRecurringNextDueAt,
	});
	expect(attempts[1]?.body).toEqual(attempts[0]?.body);
});

test('a malformed recurring-expense success replays the queued request with its original key', async ({
	page,
}) => {
	await setupMember(page);
	const expectedRecurringNextDueAt = '2020-01-01T00:00:00.000Z';
	const currentTemplate = recurringExpense({ nextDueAt: expectedRecurringNextDueAt });
	let committedExpense: ReturnType<typeof expense> | null = null;
	await mockReads(
		page,
		[currentTemplate],
		() => (committedExpense ? [committedExpense] : []),
		() => [currentTemplate],
	);
	const attempts: RequestAttempt[] = [];
	await page.route(`**${API}/expenses`, async (route) => {
		if (route.request().method() !== 'POST') return route.fallback();
		const attempt = recordAttempt(route);
		attempts.push(attempt);
		if (attempts.length === 1) {
			committedExpense = expense('created-recurring-expense', 'Miete');
			await page.evaluate(() => {
				Object.defineProperty(navigator, 'onLine', { configurable: true, get: () => false });
			});
			return route.fulfill({
				status: 200,
				headers: { 'content-type': 'application/json' },
				body: '{"expense":',
			});
		}
		return route.fulfill({
			json: {
				expense: committedExpense ?? expense('created-recurring-expense', 'Miete'),
				warning: null,
			},
		});
	});

	await navigateToFeature(page, `/wg/${FIXTURE_WG.shareCode}/expenses?filter=recurring`);
	await dismissOnboarding(page);
	const create = page.getByRole('button', { name: 'Erfassen: Miete' });

	await create.click();
	await expect.poll(() => attempts.length).toBe(1);
	await expect.poll(() => queuedRecurringExpenseCount(page)).toBe(1);
	await create.click();
	await expect(
		page.getByText(
			'Ausgabe offline vorgemerkt. Die Fixkosten ändern sich erst, wenn du wieder online bist.',
		),
	).toBeVisible();
	await expect.poll(() => queuedRecurringExpenseCount(page)).toBe(1);
	expect(attempts).toHaveLength(1);

	const replayPage = await page.context().newPage();
	await replayPage.addInitScript(() => {
		Object.defineProperty(navigator, 'onLine', { configurable: true, get: () => false });
	});
	await mockReads(
		replayPage,
		[currentTemplate],
		() => (committedExpense ? [committedExpense] : []),
		() => [currentTemplate],
	);
	let replayEnabled = false;
	const blockedAttempts: RequestAttempt[] = [];
	await replayPage.route(`**${API}/expenses`, async (route) => {
		if (route.request().method() !== 'POST') return route.fallback();
		if (!replayEnabled) {
			blockedAttempts.push(recordAttempt(route));
			return route.abort();
		}
		attempts.push(recordAttempt(route));
		return route.fulfill({
			json: {
				expense: committedExpense ?? expense('created-recurring-expense', 'Miete'),
				warning: null,
			},
		});
	});
	await navigateToFeature(replayPage, `/wg/${FIXTURE_WG.shareCode}/expenses?filter=recurring`);
	await dismissOnboarding(replayPage);
	await expect.poll(() => queuedRecurringExpenseCount(replayPage)).toBe(1);
	await expectOfflineAutoSyncBackoff(
		replayPage,
		'expense.create',
		blockedAttempts,
		attempts[0]?.key ?? null,
	);
	await expect(replayPage.locator('[data-offline-banner]')).toContainText('1 Änderung wartet');

	replayEnabled = true;
	await sendQueueIfStillPending(replayPage, () => queuedRecurringExpenseCount(replayPage));
	await expect.poll(() => attempts.length).toBe(2);
	await expect.poll(() => queuedRecurringExpenseCount(replayPage)).toBe(0);
	expect(attempts).toHaveLength(2);

	expect(attempts[0]?.key).toBeTruthy();
	expect(attempts[1]?.key).toBe(attempts[0]?.key);
	expect(attempts[0]?.body).toMatchObject({
		recurringExpenseId: 'recurring-rent',
		expectedRecurringNextDueAt,
	});
	// The queued replay is stamped with its queue day; the first online attempt left it to the server.
	const { occurredAt, ...replayBody } = (attempts[1]?.body ?? {}) as Record<string, unknown>;
	expect(typeof occurredAt).toBe('string');
	expect(replayBody).toEqual(attempts[0]?.body);
});

test('recurring-source form retries keep the original due date and POST body', async ({ page }) => {
	await setupMember(page);
	await reportDataChangedOnEveryPoll(page, `/api/wg/${FIXTURE_WG.shareCode}`);
	const expectedRecurringNextDueAt = '2026-09-01T00:00:00.000Z';
	let currentTemplate = recurringExpense({ nextDueAt: expectedRecurringNextDueAt });
	let serverCommitted = false;
	let refreshedTemplate = false;
	await mockReads(
		page,
		[currentTemplate],
		() => (serverCommitted ? [expense('committed-recurring-expense', 'Miete')] : []),
		() => {
			if (serverCommitted) refreshedTemplate = true;
			return [currentTemplate];
		},
	);
	const attempts: RequestAttempt[] = [];
	await page.route(`**${API}/expenses`, async (route) => {
		if (route.request().method() !== 'POST') return route.fallback();
		attempts.push(recordAttempt(route));
		if (attempts.length === 1) {
			serverCommitted = true;
			currentTemplate = recurringExpense({ nextDueAt: '2026-09-24T00:00:00.000Z' });
			return route.fulfill({ status: 500, json: { error: 'temporarily_unavailable' } });
		}
		return route.fulfill({
			json: { expense: expense('created-recurring-expense', 'Miete'), warning: null },
		});
	});

	await navigateToFeature(page, `/wg/${FIXTURE_WG.shareCode}/expenses?recurring=recurring-rent`);
	await dismissOnboarding(page);
	const form = page.getByRole('dialog');
	const save = form.getByRole('button', { name: 'Ausgabe speichern' });
	await save.click();
	await expect.poll(() => attempts.length).toBe(1);
	await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
	await expect.poll(() => refreshedTemplate).toBe(true);
	await save.click();
	await expect.poll(() => attempts.length).toBe(2);

	expect(attempts[0]?.key).toBeTruthy();
	expect(attempts[1]?.key).toBe(attempts[0]?.key);
	expect(attempts[0]?.body).toMatchObject({
		recurringExpenseId: 'recurring-rent',
		expectedRecurringNextDueAt,
	});
	expect(attempts[1]?.body).toEqual(attempts[0]?.body);
});

test('recurring template retries keep separate keys when requests are interleaved', async ({
	page,
}) => {
	await setupMember(page);
	await mockReads(page, [
		recurringExpense({ id: 'recurring-rent', description: 'Miete' }),
		recurringExpense({ id: 'recurring-internet', description: 'Internet' }),
	]);
	const attempts: RequestAttempt[] = [];
	const releaseResponses: Array<() => void> = [];
	await page.route(`**${API}/expenses`, async (route) => {
		if (route.request().method() !== 'POST') return route.fallback();
		attempts.push(recordAttempt(route));
		await new Promise<void>((resolve) => releaseResponses.push(resolve));
		return route.fulfill({ status: 500, json: { error: 'temporarily_unavailable' } });
	});

	await navigateToFeature(page, `/wg/${FIXTURE_WG.shareCode}/expenses?filter=recurring`);
	await dismissOnboarding(page);
	const rent = page.getByRole('button', { name: 'Erfassen: Miete' });
	const internet = page.getByRole('button', {
		name: 'Erfassen: Internet',
	});
	try {
		for (const [index, button] of [rent, internet, rent].entries()) {
			// Keep WebKit's smooth scrolling from moving the target during the click.
			await button.evaluate((element) =>
				element.scrollIntoView({ block: 'center', behavior: 'instant' }),
			);
			await button.click();
			await expect.poll(() => attempts.length).toBe(index + 1);
			await expect(rent).toBeDisabled();
			await expect(internet).toBeDisabled();
			releaseResponses[index]?.();
			await expect(rent).toBeEnabled();
			await expect(internet).toBeEnabled();
		}
	} finally {
		for (const release of releaseResponses) release();
	}

	expect(attempts[0]?.key).toBeTruthy();
	expect(attempts[1]?.key).not.toBe(attempts[0]?.key);
	expect(attempts[2]?.key).toBe(attempts[0]?.key);
	expect(attempts[2]?.body).toEqual(attempts[0]?.body);
});

test('recurring expense retry keeps its key until template advance succeeds', async ({ page }) => {
	await setupMember(page);
	let serverCommitted = false;
	const committedExpense = expense('committed-recurring-expense', 'Miete');
	await mockReads(page, [recurringExpense()], () => (serverCommitted ? [committedExpense] : []));
	const attempts: RequestAttempt[] = [];
	let advanceAttempts = 0;
	await page.route(`**${API}/recurring-expenses`, async (route) => {
		if (route.request().method() !== 'PATCH') return route.fallback();
		advanceAttempts += 1;
		if (advanceAttempts === 1) {
			return route.fulfill({ status: 500, json: { error: 'temporarily_unavailable' } });
		}
		return route.fulfill({
			json: { recurringExpense: recurringExpense({ nextDueAt: '2026-10-01T00:00:00.000Z' }) },
		});
	});
	await page.route(`**${API}/expenses`, async (route) => {
		if (route.request().method() !== 'POST') return route.fallback();
		attempts.push(recordAttempt(route));
		serverCommitted = true;
		return route.fulfill({ json: { expense: committedExpense, warning: null } });
	});

	await navigateToFeature(page, `/wg/${FIXTURE_WG.shareCode}/expenses?filter=recurring`);
	await dismissOnboarding(page);
	const create = page.getByRole('button', { name: 'Erfassen: Miete' });
	await create.click();
	await expect.poll(() => attempts.length).toBe(1);
	await expect.poll(() => advanceAttempts).toBe(1);
	await expect(create).toBeEnabled();
	await create.click();
	await expect.poll(() => attempts.length).toBe(2);
	await expect.poll(() => advanceAttempts).toBe(2);

	expect(attempts[0]?.key).toBeTruthy();
	expect(attempts[1]?.key).toBe(attempts[0]?.key);
	await expect(page.locator('#expense-committed-recurring-expense')).toHaveCount(1);
});

test('an already-advanced period gets a new key and due date on the next create', async ({
	page,
}) => {
	await setupMember(page);
	const originalDueAt = '2026-09-01T00:00:00.000Z';
	const advancedDueAt = '2026-09-24T00:00:00.000Z';
	let currentTemplate = recurringExpense({ nextDueAt: originalDueAt });
	let serverCommitted = false;
	let refreshedAdvancedTemplate = false;
	await mockReads(
		page,
		[currentTemplate],
		() => (serverCommitted ? [expense('prior-period-expense', 'Miete')] : []),
		() => {
			if (currentTemplate.nextDueAt === advancedDueAt) refreshedAdvancedTemplate = true;
			return [currentTemplate];
		},
	);
	const postAttempts: RequestAttempt[] = [];
	const advanceAttempts: RequestAttempt[] = [];
	await page.route(`**${API}/recurring-expenses`, async (route) => {
		if (route.request().method() !== 'PATCH') return route.fallback();
		advanceAttempts.push(recordAttempt(route));
		if (advanceAttempts.length === 1) {
			currentTemplate = recurringExpense({ nextDueAt: advancedDueAt });
			return route.fulfill({
				status: 409,
				json: { error: 'recurring_expense_already_advanced' },
			});
		}
		currentTemplate = recurringExpense({ nextDueAt: '2026-10-24T00:00:00.000Z' });
		return route.fulfill({ json: { recurringExpense: currentTemplate } });
	});
	await page.route(`**${API}/expenses`, async (route) => {
		if (route.request().method() !== 'POST') return route.fallback();
		postAttempts.push(recordAttempt(route));
		serverCommitted = true;
		return route.fulfill({
			json: {
				expense: expense(`recurring-period-${postAttempts.length}`, 'Miete'),
				warning: null,
			},
		});
	});

	await navigateToFeature(page, `/wg/${FIXTURE_WG.shareCode}/expenses?filter=recurring`);
	await dismissOnboarding(page);
	const create = page.getByRole('button', { name: 'Erfassen: Miete' });
	await create.click();
	await expect.poll(() => postAttempts.length).toBe(1);
	await expect.poll(() => advanceAttempts.length).toBe(1);
	await expect.poll(() => refreshedAdvancedTemplate).toBe(true);
	await expect(create).toBeEnabled();
	await create.click();
	await expect.poll(() => postAttempts.length).toBe(2);

	expect(postAttempts[0]?.key).toBeTruthy();
	expect(postAttempts[1]?.key).not.toBe(postAttempts[0]?.key);
	expect(postAttempts[0]?.body).toMatchObject({
		recurringExpenseId: 'recurring-rent',
		expectedRecurringNextDueAt: originalDueAt,
	});
	expect(postAttempts[1]?.body).toMatchObject({
		recurringExpenseId: 'recurring-rent',
		expectedRecurringNextDueAt: advancedDueAt,
	});
});

test('an accepted offline recurring expense is not queued again after reload', async ({ page }) => {
	await setupMember(page);
	await page.addInitScript(() => {
		Object.defineProperty(navigator, 'onLine', { configurable: true, get: () => false });
	});
	await mockReads(page, [recurringExpense()]);
	await page.route(`**${API}/expenses`, async (route) => {
		if (route.request().method() !== 'POST') return route.fallback();
		return route.abort();
	});

	await navigateToFeature(page, `/wg/${FIXTURE_WG.shareCode}/expenses?filter=recurring`);
	await dismissOnboarding(page);
	await page.getByRole('button', { name: 'Erfassen: Miete' }).click();
	await expect(page.getByText(/Ausgabe offline vorgemerkt/)).toBeVisible();
	await expect.poll(() => queuedRecurringExpenseCount(page)).toBe(1);

	// A fresh page in the same context preserves localStorage without the
	// setupMember init script that intentionally clears the queue on reload.
	const reloadedPage = await page.context().newPage();
	await reloadedPage.addInitScript(() => {
		Object.defineProperty(navigator, 'onLine', { configurable: true, get: () => false });
	});
	await mockReads(reloadedPage, [recurringExpense()]);
	let replayEnabled = false;
	const replayAttempts: RequestAttempt[] = [];
	await reloadedPage.route(`**${API}/expenses`, async (route) => {
		if (route.request().method() !== 'POST') return route.fallback();
		if (!replayEnabled) return route.abort();
		replayAttempts.push(recordAttempt(route));
		return route.fulfill({
			json: { expense: expense('synced-recurring-expense', 'Miete'), warning: null },
		});
	});
	await reloadedPage.goto(`/wg/${FIXTURE_WG.shareCode}/expenses?filter=recurring`);
	await dismissOnboarding(reloadedPage);
	await expect.poll(() => queuedRecurringExpenseCount(reloadedPage)).toBe(1);
	const create = reloadedPage.getByRole('button', {
		name: 'Erfassen: Miete',
	});
	await expect(create).toBeVisible();
	await create.click();
	await expect.poll(() => queuedRecurringExpenseCount(reloadedPage)).toBe(1);

	replayEnabled = true;
	await sendQueueIfStillPending(reloadedPage, () => queuedRecurringExpenseCount(reloadedPage));
	await expect.poll(() => replayAttempts.length).toBe(1);
	await expect.poll(() => queuedRecurringExpenseCount(reloadedPage)).toBe(0);
	expect(replayAttempts[0]?.key).toBeTruthy();
	expect(replayAttempts[0]?.body).toMatchObject({
		recurringExpenseId: 'recurring-rent',
		expectedRecurringNextDueAt: '2020-01-01T00:00:00.000Z',
	});
});
