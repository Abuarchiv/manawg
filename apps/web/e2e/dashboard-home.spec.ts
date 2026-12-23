// Start overview home cards, large-data render limit and member avatar colors.
// Why: The first screen aggregates every feature; cards must stay correct with large data.

import { expect, type Page, test } from '@playwright/test';
import { getBerlinWeekWindow } from '../src/composition/dashboard-insights';
import { instantAtBerlinWallTime } from '../src/core/utils/berlin-day';
import {
	dismissOnboarding,
	FIXTURE_WG,
	mockDashboard,
	mockUnreadCount,
	navigateToFeature,
	setupMember,
	skipUnlessFixtures,
} from './support/helpers';

test.describe('daily overview home', () => {
	const BASE = `/api/wg/${FIXTURE_WG.shareCode}`;

	function dayKeyOffset(dayKey: string, offset: number): string {
		const [year, month, day] = dayKey.split('-').map(Number);
		return new Date(Date.UTC(year ?? 0, (month ?? 1) - 1, (day ?? 1) + offset))
			.toISOString()
			.slice(0, 10);
	}

	function nextAgendaDay(todayKey: string): string {
		const weekday = new Date(`${todayKey}T00:00:00.000Z`).getUTCDay();
		const daysUntilSunday = (7 - weekday) % 7;
		return dayKeyOffset(todayKey, Math.min(1, daysUntilSunday));
	}

	function atBerlin(dayKey: string, minutes: number): string {
		const date = instantAtBerlinWallTime(dayKey, minutes);
		if (!date) throw new Error(`Invalid Berlin wall time: ${dayKey} ${minutes}`);
		return date.toISOString();
	}

	function fixtureDashboard(dueChores: unknown[] = []) {
		return {
			balances: [
				{
					memberId: FIXTURE_WG.memberId,
					memberName: FIXTURE_WG.memberName,
					color: null,
					paidCents: 0,
					owedCents: 1250,
					balanceCents: -1250,
					currency: 'EUR',
				},
				{
					memberId: 'anna',
					memberName: 'Anna',
					color: null,
					paidCents: 1250,
					owedCents: 0,
					balanceCents: 1250,
					currency: 'EUR',
				},
				{
					memberId: FIXTURE_WG.memberId,
					memberName: FIXTURE_WG.memberName,
					color: null,
					paidCents: 300,
					owedCents: 0,
					balanceCents: 300,
					currency: 'CHF',
				},
				{
					memberId: 'anna',
					memberName: 'Anna',
					color: null,
					paidCents: 0,
					owedCents: 300,
					balanceCents: -300,
					currency: 'CHF',
				},
			],
			spendByDay: [],
			totalSpendByCurrency: {},
			weekSpendByCurrency: {},
			monthSpendByCurrency: {},
			openShoppingCount: 3,
			openShoppingTop: ['Milch'],
			dueChores,
			activity: [],
			myOpenAnnouncements: [
				{
					id: 'request-1',
					kind: 'request',
					content: 'Paket abholen',
					createdAt: new Date().toISOString(),
				},
			],
			dueRecurringExpenses: [
				{
					id: 'internet',
					description: 'Internet',
					amountCents: 2990,
					currency: 'EUR',
					nextDueAt: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
				},
			],
			absentMembers: [],
			setup: {
				choreCount: dueChores.length,
				hasExpense: true,
				hasShoppingItem: true,
				hasAnnouncement: true,
				notificationsEnabled: false,
			},
		};
	}

	async function mockChoresDashboard(page: Page, dueChores: unknown[]) {
		await mockDashboard(page, BASE, fixtureDashboard(dueChores));
		await mockUnreadCount(page, BASE);
	}

	test('shows personal actions and a separate Berlin week agenda', async ({ page }, testInfo) => {
		const fixtureNow = Date.parse('2026-09-27T10:00:00.000Z');
		await page.clock.install({ time: new Date(fixtureNow) });
		await setupMember(page);
		const window = getBerlinWeekWindow(fixtureNow);
		const agendaDay = nextAgendaDay(window.todayKey);
		const previousWeek = dayKeyOffset(agendaDay, -7);
		const yesterday = dayKeyOffset(window.todayKey, -1);
		const chores = [
			{
				id: 'mine',
				title: 'Bad putzen',
				nextDueAt: atBerlin(window.todayKey, 23 * 60),
				overdue: false,
				assignedMemberId: FIXTURE_WG.memberId,
				assignedMemberName: FIXTURE_WG.memberName,
				assignedColor: null,
			},
			{
				id: 'overdue',
				title: 'Flur reinigen',
				nextDueAt: atBerlin(yesterday, 10 * 60),
				overdue: true,
				assignedMemberId: 'anna',
				assignedMemberName: 'Anna',
				assignedColor: null,
			},
			{
				id: 'other',
				title: 'Küche putzen',
				nextDueAt: atBerlin(agendaDay, 11 * 60),
				overdue: false,
				assignedMemberId: 'anna',
				assignedMemberName: 'Anna',
				assignedColor: null,
			},
		];
		await mockChoresDashboard(page, chores);
		await page.route(new RegExp(`${BASE}/events\\?`), (route) =>
			route.fulfill({
				status: 200,
				json: {
					events: [
						{
							id: 'all-day',
							title: 'WG-Frühstück',
							description: null,
							startsAt: `${agendaDay}T00:00:00.000Z`,
							endsAt: null,
							allDay: true,
							location: 'Küche',
							recurrence: null,
						},
						{
							id: 'weekly',
							title: 'WG-Abendessen',
							description: null,
							startsAt: atBerlin(previousWeek, 18 * 60),
							endsAt: null,
							allDay: false,
							location: 'Küche',
							recurrence: 'FREQ=WEEKLY',
						},
					],
				},
			}),
		);

		await navigateToFeature(page, `/wg/${FIXTURE_WG.shareCode}`);
		await dismissOnboarding(page);

		const personal = page.getByRole('region', { name: 'Für dich' });
		await expect(personal.getByText('Bad putzen', { exact: true })).toBeVisible();
		await expect(personal.getByText('Flur reinigen', { exact: true })).toHaveCount(0);
		await personal.getByRole('button', { name: 'Weitere anzeigen (1)' }).click();
		await expect(personal.getByRole('link', { name: /Internet.*Fixkosten.*29,90/ })).toBeVisible();
		await expect(personal.getByRole('link', { name: /Paket abholen/ })).toBeVisible();
		// Each currency keeps its own row, and the words say which way the money goes.
		await expect(
			personal.getByRole('link', { name: /Du schuldest\s*Anna\s*12,50\s*€/ }),
		).toBeVisible();
		await expect(
			personal.getByRole('link', { name: /Du bekommst\s*von Anna\s*3,00\s*CHF/ }),
		).toBeVisible();
		const missing = page.getByRole('region', { name: 'Fehlt zu Hause' });
		await expect(missing.getByRole('link', { name: 'Alle 3' })).toBeVisible();
		await expect(missing.getByRole('link', { name: 'Milch' })).toBeVisible();

		const agenda = page.getByRole('region', { name: 'Diese Woche' });
		// Overdue entries lead the row and say since when they are open.
		await expect(agenda.getByRole('listitem').first()).toContainText(
			/Seit Samstag offen.*Flur reinigen/,
		);
		await expect(agenda.getByText('Küche putzen', { exact: true })).toBeVisible();
		await expect(agenda.getByText('WG-Frühstück', { exact: true })).toBeVisible();
		await expect(agenda.getByText('WG-Abendessen', { exact: true })).toBeVisible();
		await expect(agenda.getByText('Bad putzen', { exact: true })).toHaveCount(0);

		const weekHeader = agenda.locator(':scope > div').first();
		const weekHeading = agenda.getByRole('heading', { name: 'Diese Woche' });
		const calendarLink = agenda.getByRole('link', { name: 'Kalender' });
		for (const theme of ['light', 'dark'] as const) {
			for (const width of [320, 360, 390]) {
				await page.setViewportSize({ width, height: 844 });
				await page.emulateMedia({ colorScheme: theme });
				await expect
					.poll(() => page.locator('html').evaluate((node) => node.classList.contains('dark')))
					.toBe(theme === 'dark');
				await page.evaluate(() => globalThis.scrollTo(0, 0));
				// The dev server's overlay script can be wider than a phone; it is not part of the page.
				await page.evaluate(() => document.querySelector('[data-nextjs-dev-overlay]')?.remove());
				const layout = await page.evaluate(() => ({
					viewport: document.documentElement.clientWidth,
					page: document.documentElement.scrollWidth,
				}));
				expect(layout.page).toBeLessThanOrEqual(layout.viewport);
				await expect(calendarLink).toBeVisible();
				const [rootFontSize, hitTarget] = await Promise.all([
					page
						.locator('html')
						.evaluate((node) => Number.parseFloat(getComputedStyle(node).fontSize)),
					calendarLink.evaluate((node) => {
						const target = getComputedStyle(node, '::after');
						return {
							height: Number.parseFloat(target.height),
							minWidth: Number.parseFloat(target.minWidth),
						};
					}),
				]);
				expect(rootFontSize).toBeLessThan(32);
				expect(hitTarget.height).toBeGreaterThanOrEqual(44);
				expect(hitTarget.minWidth).toBeGreaterThanOrEqual(44);
				await calendarLink.focus();
				await expect(calendarLink).toBeFocused();
				await weekHeader.screenshot({
					path: testInfo.outputPath(`week-header-${width}-${theme}.png`),
					animations: 'disabled',
				});
				await page.screenshot({
					path: testInfo.outputPath(`home-${width}-${theme}.png`),
					animations: 'disabled',
				});

				const lastRow = missing.getByRole('link', { name: 'Milch' });
				// Scroll all the way down like a user: the page reserves room at the bottom for the navigation.
				// `instant`: html has scroll-behavior:smooth, so a plain scrollTo would still be animating.
				await page.evaluate(() =>
					globalThis.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }),
				);
				const [rowBounds, navBounds] = await Promise.all([
					lastRow.evaluate((node) => node.getBoundingClientRect().toJSON()),
					page
						.locator('nav[data-app-chrome]')
						.evaluate((node) => node.getBoundingClientRect().toJSON()),
				]);
				expect(rowBounds.bottom).toBeLessThanOrEqual(navBounds.top);
				await page.screenshot({
					path: testInfo.outputPath(`home-agenda-${width}-${theme}.png`),
					animations: 'disabled',
				});
			}
		}

		for (const theme of ['light', 'dark'] as const) {
			for (const width of [320, 360, 390]) {
				await page.setViewportSize({ width, height: 844 });
				await page.emulateMedia({ colorScheme: theme });
				await expect
					.poll(() => page.locator('html').evaluate((node) => node.classList.contains('dark')))
					.toBe(theme === 'dark');
				await page.locator('html').evaluate((node) => {
					node.style.fontSize = '32px';
				});
				await page.evaluate(() => globalThis.scrollTo(0, 0));

				await expect(calendarLink).toBeVisible();
				const [rootFontSize, headingFontSize, hitTarget] = await Promise.all([
					page
						.locator('html')
						.evaluate((node) => Number.parseFloat(getComputedStyle(node).fontSize)),
					weekHeading.evaluate((node) => Number.parseFloat(getComputedStyle(node).fontSize)),
					calendarLink.evaluate((node) => {
						const target = getComputedStyle(node, '::after');
						return {
							height: Number.parseFloat(target.height),
							minWidth: Number.parseFloat(target.minWidth),
						};
					}),
				]);
				expect(rootFontSize).toBe(32);
				expect(headingFontSize).toBeGreaterThanOrEqual(26);
				expect(hitTarget.height).toBeGreaterThanOrEqual(44);
				expect(hitTarget.minWidth).toBeGreaterThanOrEqual(44);
				await calendarLink.focus();
				await expect(calendarLink).toBeFocused();

				const layout = await page.evaluate(() => ({
					viewport: document.documentElement.clientWidth,
					page: document.documentElement.scrollWidth,
				}));
				expect(layout.page).toBeLessThanOrEqual(layout.viewport);
				await weekHeader.screenshot({
					path: testInfo.outputPath(`week-header-32px-${width}-${theme}.png`),
					animations: 'disabled',
				});
				await page.screenshot({
					path: testInfo.outputPath(`home-32px-${width}-${theme}.png`),
					animations: 'disabled',
				});
			}
		}
	});

	test('keeps chores visible when the independent event read fails', async ({ page }) => {
		await setupMember(page);
		const window = getBerlinWeekWindow(Date.now());
		const agendaDay = nextAgendaDay(window.todayKey);
		await mockChoresDashboard(page, [
			{
				id: 'other',
				title: 'Küche putzen',
				nextDueAt: atBerlin(agendaDay, 11 * 60),
				overdue: false,
				assignedMemberId: 'anna',
				assignedMemberName: 'Anna',
				assignedColor: null,
			},
		]);
		await page.route(new RegExp(`${BASE}/events\\?`), (route) =>
			route.fulfill({ status: 503, json: { error: 'temporarily_unavailable' } }),
		);

		await navigateToFeature(page, `/wg/${FIXTURE_WG.shareCode}`);
		await dismissOnboarding(page);

		const agenda = page.getByRole('region', { name: 'Diese Woche' });
		await expect(agenda.getByText('Küche putzen', { exact: true })).toBeVisible();
		await expect(agenda.getByText('Termine konnten nicht geladen werden.')).toBeVisible();
		await expect(agenda.getByText(/keine Termine oder Putzaufgaben/i)).toHaveCount(0);
	});

	test('keeps one completion key across 5xx, 429, and offline retries', async ({ page }) => {
		await setupMember(page);
		const window = getBerlinWeekWindow(Date.now());
		const chore = {
			id: 'mine',
			title: 'Bad putzen',
			nextDueAt: atBerlin(window.todayKey, 23 * 60),
			overdue: false,
			assignedMemberId: FIXTURE_WG.memberId,
			assignedMemberName: FIXTURE_WG.memberName,
			assignedColor: null,
		};
		let dashboardReads = 0;
		await page.route(`**${BASE}/dashboard`, (route) => {
			dashboardReads += 1;
			return route.fulfill({
				status: 200,
				json: fixtureDashboard(dashboardReads === 1 ? [chore] : []),
			});
		});
		await mockUnreadCount(page, BASE);
		await page.route(new RegExp(`${BASE}/events\\?`), (route) =>
			route.fulfill({ status: 200, json: { events: [] } }),
		);
		const attempts: Array<number | 'offline'> = [503, 429, 'offline', 200];
		const idempotencyKeys: string[] = [];
		await page.route(new RegExp(`${BASE}/chores/mine/complete$`), async (route) => {
			const response = attempts[idempotencyKeys.length];
			idempotencyKeys.push(route.request().headers()['idempotency-key'] ?? '');
			if (response === 'offline') return route.abort('failed');
			return route.fulfill({
				status: response ?? 500,
				json: response === 200 ? { ok: true } : { error: 'temporarily_unavailable' },
			});
		});

		await navigateToFeature(page, `/wg/${FIXTURE_WG.shareCode}`);
		await dismissOnboarding(page);
		// One tap completes; after a failure the row is back and another tap retries.
		const complete = page.getByRole('button', { name: 'Als erledigt markieren: Bad putzen' });
		const failure = page.getByText(
			'Die Erledigung konnte nicht gespeichert werden: Versuche es gleich erneut.',
		);

		await complete.click();
		await expect(failure.first()).toBeVisible();
		await expect(complete).toBeVisible();
		await complete.click();
		await expect.poll(() => idempotencyKeys.length).toBe(2);
		await expect(complete).toBeVisible();
		// Offline the completion is queued like in the cleaning plan, with the same key.
		await complete.click();
		await expect(page.getByText(/Wird gesendet, sobald du online bist/)).toBeVisible();
		await expect(page.getByRole('alertdialog')).toHaveCount(0);
		await expect(page.getByText('Bad putzen', { exact: true })).toHaveCount(0);
		// With the dialog closed, a fourth request can only be the sync replaying the queued key.
		await page.evaluate(() => globalThis.dispatchEvent(new Event('online')));
		await expect.poll(() => idempotencyKeys.length).toBe(4);
		expect(new Set(idempotencyKeys).size).toBe(1);
	});

	test('shows a saving label and keeps focus while a completion request is in flight', async ({
		page,
	}) => {
		await setupMember(page);
		const chore = {
			id: 'mine',
			title: 'Bad putzen',
			// Overdue: a late chore still asks first, and its dialog shows the saving state.
			nextDueAt: new Date(Date.now() - 3 * 86_400_000).toISOString(),
			overdue: true,
			assignedMemberId: FIXTURE_WG.memberId,
			assignedMemberName: FIXTURE_WG.memberName,
			assignedColor: null,
		};
		await mockChoresDashboard(page, [chore]);
		await page.route(new RegExp(`${BASE}/events\\?`), (route) =>
			route.fulfill({ status: 200, json: { events: [] } }),
		);
		let resolveComplete: (() => void) | undefined;
		const held = new Promise<void>((resolve) => {
			resolveComplete = resolve;
		});
		await page.route(new RegExp(`${BASE}/chores/mine/complete$`), async (route) => {
			await held;
			return route.fulfill({ status: 200, json: { ok: true } });
		});

		await navigateToFeature(page, `/wg/${FIXTURE_WG.shareCode}`);
		await dismissOnboarding(page);
		await page.getByRole('button', { name: 'Aufgabe nachholen: Bad putzen' }).click();
		await page.getByRole('button', { name: 'Ja, erledigt: Bad putzen' }).click();

		// While the request is in flight the confirm button keeps focus (aria-disabled,
		// not disabled) and says it is saving.
		const confirm = page.getByRole('button', { name: 'Ja, erledigt: Bad putzen' });
		await expect(confirm).toHaveAttribute('aria-disabled', 'true');
		await expect(confirm).toBeFocused();
		await expect(confirm).toContainText('Speichert…');

		resolveComplete?.();
		await expect(page.getByText('Bad putzen erledigt.')).toBeVisible();
	});

	test('does not show a settled or empty state when the dashboard read fails', async ({ page }) => {
		await setupMember(page);
		await page.route(`**${BASE}/dashboard`, (route) =>
			route.fulfill({ status: 503, json: { error: 'temporarily_unavailable' } }),
		);
		await mockUnreadCount(page, BASE);
		await page.route(new RegExp(`${BASE}/events\\?`), (route) =>
			route.fulfill({ status: 200, json: { events: [] } }),
		);

		await navigateToFeature(page, `/wg/${FIXTURE_WG.shareCode}`);
		await dismissOnboarding(page);

		const failure = page.getByRole('main').getByRole('alert');
		await expect(failure).toContainText('Die Startseite konnte nicht geladen werden');
		await expect(failure.getByRole('button', { name: 'Erneut laden' })).toBeVisible();
		// Nothing was read, so nothing may claim that there is nothing to do.
		await expect(page.getByText('Heute keine Putzaufgabe')).toHaveCount(0);
		await expect(page.getByRole('region', { name: 'Für dich' })).toHaveCount(0);
	});

	test('a page nobody touches stops polling until the next input', async ({ page }) => {
		await page.clock.install({ time: new Date('2026-09-27T10:00:00.000Z') });
		await setupMember(page);
		await mockChoresDashboard(page, []);
		let pollReads = 0;
		await page.route(`**${BASE}/changes`, (route) => {
			pollReads++;
			return route.fulfill({ status: 200, json: { data: '0', members: '0', chat: '0' } });
		});

		await navigateToFeature(page, `/wg/${FIXTURE_WG.shareCode}`);
		await dismissOnboarding(page);
		// The layout's server render is the baseline; the first check runs one period later.
		await page.clock.runFor(31_000);
		await expect.poll(() => pollReads).toBeGreaterThan(0);

		// Past the five idle minutes, a whole poll period passes without a request.
		await page.clock.fastForward(6 * 60_000);
		const idlePolls = pollReads;
		await page.clock.runFor(60_000);
		expect(pollReads).toBe(idlePolls);

		await page.keyboard.press('Shift');
		await page.clock.runFor(2_000);
		await expect.poll(() => pollReads).toBeGreaterThan(idlePolls);
	});

	test('refreshes the agenda range after Berlin midnight on resume', async ({ page }) => {
		await page.clock.install({ time: new Date('2026-09-27T21:59:30.000Z') });
		await setupMember(page);
		await mockChoresDashboard(page, []);
		await mockUnreadCount(page, BASE);
		const eventRangeStarts: string[] = [];
		await page.route(new RegExp(`${BASE}/events\\?`), (route) => {
			const url = new URL(route.request().url());
			eventRangeStarts.push(url.searchParams.get('from') ?? '');
			return route.fulfill({ status: 200, json: { events: [] } });
		});

		await navigateToFeature(page, `/wg/${FIXTURE_WG.shareCode}`);
		await dismissOnboarding(page);
		await expect.poll(() => eventRangeStarts.length).toBe(1);
		await expect(eventRangeStarts[0]).toBe('2026-09-26T22:00:00.000Z');

		await page.clock.fastForward(60_000);
		await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
		await expect.poll(() => eventRangeStarts.includes('2026-09-27T22:00:00.000Z')).toBe(true);
	});
});

test.describe('large data render limit', () => {
	skipUnlessFixtures();

	const TOTAL = 500;

	test('ausgaben renders only a page of 500 expenses and loads more on demand', async ({
		page,
	}) => {
		const { memberId, memberName, shareCode } = FIXTURE_WG;
		await setupMember(page);
		await page.route(`**/api/wg/${shareCode}/members`, (route) =>
			route.fulfill({
				json: {
					members: [{ id: memberId, name: memberName, color: null, active: true }],
					viewerIsAdmin: false,
				},
			}),
		);
		await page.route(`**/api/wg/${shareCode}/expenses`, (route) =>
			route.fulfill({
				json: {
					expenses: Array.from({ length: TOTAL }, (_, i) => {
						const at = new Date(Date.UTC(2026, 8, 24) - i * 36 * 3600_000).toISOString();
						return {
							id: `00000000-0000-4000-8000-${String(i).padStart(12, '0')}`,
							paidByMemberId: memberId,
							amountCents: 1000 + i,
							currency: 'EUR',
							description: `Ausgabe ${i}`,
							category: 'other',
							imageUrl: null,
							occurredAt: at,
							createdAt: at,
							updatedAt: at,
							splits: [],
						};
					}),
					payments: [],
				},
			}),
		);
		await page.route(`**/api/wg/${shareCode}/recurring-expenses`, (route) =>
			route.fulfill({ json: { recurringExpenses: [] } }),
		);
		await page.route(`**/api/wg/${shareCode}/dashboard`, (route) =>
			route.fulfill({ json: { openShoppingCount: 0, dueChores: [], dueRecurringExpenses: [] } }),
		);
		await mockUnreadCount(page, `/api/wg/${shareCode}`);

		await navigateToFeature(page, `/wg/${shareCode}/expenses`);
		await dismissOnboarding(page);

		const rows = page.locator('li[id^="expense-"]');
		await expect(rows.first()).toBeVisible();
		await expect(rows).toHaveCount(60);
		// The button sits thousands of pixels down. WebKit can hit-test a click against the
		// pre-scroll layout when it follows the scroll immediately, so scroll first and wait.
		const showMore = page.getByRole('button', { name: /Mehr anzeigen \(440\)/ });
		await showMore.scrollIntoViewIfNeeded();
		await expect(showMore).toBeInViewport();
		await showMore.click();
		await expect(rows).toHaveCount(120);
	});
});

test.describe('member avatar color', () => {
	skipUnlessFixtures();

	// Colored avatars are an intentional brand exception (docs/brand/design-language.md).
	test('member avatars get distinct, stable colors per person', async ({ page }) => {
		await setupMember(page);
		await page.route(`**/api/wg/${FIXTURE_WG.shareCode}/members`, async (route) => {
			if (route.request().method() !== 'GET') return route.fallback();
			return route.fulfill({
				json: {
					members: [
						{ id: FIXTURE_WG.memberId, name: FIXTURE_WG.memberName, color: null, active: true },
						{ id: '0ab8c8f2-5d03-4a84-aadc-4c5d7e8abf55', name: 'Mina', color: null, active: true },
					],
					viewerIsAdmin: true,
				},
			});
		});

		await navigateToFeature(page, `/wg/${FIXTURE_WG.shareCode}/expenses`);
		await page.getByRole('button', { name: 'Ausgabe hinzufügen', exact: true }).click();
		const own = page.locator('span[aria-hidden]', { hasText: /^J$/ }).first();
		const other = page.locator('span[aria-hidden]', { hasText: /^M$/ }).first();
		await expect(other).toBeVisible();

		const bg = (el: typeof own) => el.evaluate((node) => getComputedStyle(node).backgroundColor);
		const muted = await page.evaluate(() => {
			const probe = document.createElement('div');
			probe.className = 'bg-muted';
			document.body.append(probe);
			const color = getComputedStyle(probe).backgroundColor;
			probe.remove();
			return color;
		});

		const [ownBg, otherBg] = [await bg(own), await bg(other)];
		expect(ownBg).not.toBe(otherBg);
		expect(ownBg).not.toBe(muted);
		expect(otherBg).not.toBe(muted);
		// Same person, same color: every avatar of the viewer on the page matches.
		for (const avatar of await page.locator('span[aria-hidden]', { hasText: /^J$/ }).all()) {
			expect(await bg(avatar)).toBe(ownBg);
		}
	});
});
