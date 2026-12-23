// Subscription summary, error notice and paused fixed costs in expenses.
// Why: Fixed costs must read correctly on a phone and never hide errors.

import { expect, test } from '@playwright/test';
import {
	dismissOnboarding,
	FIXTURE_WG,
	inMinimalMatrix,
	navigateToFeature,
	setupMember,
	skipUnlessFixtures,
} from './support/helpers';

test.describe('subscription summary responsive', () => {
	skipUnlessFixtures();
	test.use({ hasTouch: true, isMobile: true });

	const recurringExpense = {
		id: 'recurring-mobile-summary',
		description: 'Musik-Abo',
		category: 'leisure',
		amountCents: 123456,
		currency: 'EUR',
		paidByMemberId: FIXTURE_WG.memberId,
		intervalMonths: 1,
		nextDueAt: '2026-10-01T12:00:00.000Z',
		lastCreatedAt: null,
		pausedAt: null,
		splits: [{ debtorMemberId: FIXTURE_WG.memberId, amountCents: 123456 }],
	};

	for (const width of [320, 360]) {
		for (const colorScheme of ['light', 'dark'] as const) {
			for (const textScale of ['normal', '200%'] as const) {
				if (
					!inMinimalMatrix({ width, dark: colorScheme === 'dark', large: textScale !== 'normal' })
				)
					continue;
				test(`monthly summary fits ${width}px ${colorScheme} ${textScale}`, async ({ page }) => {
					await page.setViewportSize({ width, height: 740 });
					await page.emulateMedia({ colorScheme });
					await setupMember(page);
					await page.route(`**/api/wg/${FIXTURE_WG.shareCode}/members*`, (route) =>
						route.fulfill({
							json: {
								members: [
									{
										id: FIXTURE_WG.memberId,
										name: FIXTURE_WG.memberName,
										color: null,
										active: true,
									},
								],
							},
						}),
					);
					await page.route(`**/api/wg/${FIXTURE_WG.shareCode}/recurring-expenses*`, (route) =>
						route.fulfill({ json: { recurringExpenses: [recurringExpense] } }),
					);
					await navigateToFeature(page, `/wg/${FIXTURE_WG.shareCode}/recurring`);
					const label = page.getByText('Fixkosten pro Monat', { exact: true });
					await expect(label).toBeVisible();

					if (textScale === '200%') {
						await page.evaluate(() => {
							document.documentElement.style.fontSize = '200%';
						});
					}

					const summary = label.locator('xpath=..');
					await expect(summary).toContainText(/1\.234,56\s€/);
					const ownShare = page.getByText('Dein Anteil', { exact: true }).locator('xpath=..');
					await expect(ownShare).toContainText(/1\.234,56\s€/);
					const metrics = await summary.evaluate((element) => ({
						rootFontSize: getComputedStyle(document.documentElement).fontSize,
						// The amount shrinks to the width instead of being cut off at its edge; only the photo
						// next to it is cropped by the edge.
						right: Math.max(
							...Array.from(element.querySelectorAll(':scope > :not([aria-hidden]) *'), (part) =>
								Math.round(part.getBoundingClientRect().right),
							),
						),
					}));

					if (textScale === '200%') expect(metrics.rootFontSize).toBe('32px');
					expect(metrics.right).toBeLessThanOrEqual(width);
					await expect(page.locator('html')).toHaveJSProperty('scrollWidth', width);
					if (width === 320 && colorScheme === 'dark' && textScale === '200%') {
						await page.screenshot({ path: test.info().outputPath('summary-320-dark-200.png') });
					}
				});
			}
		}
	}
});

test.describe('subscription error notice', () => {
	skipUnlessFixtures();
	test.use({ hasTouch: true, isMobile: true });

	const MINA_ID = '0ab8c8f2-5d03-4a84-aadc-4c5d7e8abf55';

	test('a failed recurringExpense action does not leak its error into a freshly opened create form', async ({
		page,
	}) => {
		const recurringExpense = {
			id: 'recurring-netflix',
			description: 'Netflix',
			category: 'leisure',
			amountCents: 1499,
			currency: 'EUR',
			paidByMemberId: FIXTURE_WG.memberId,
			intervalMonths: 1,
			nextDueAt: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString(),
			lastCreatedAt: null,
			pausedAt: null,
			splits: [
				{ debtorMemberId: FIXTURE_WG.memberId, amountCents: 750 },
				{ debtorMemberId: MINA_ID, amountCents: 749 },
			],
		};

		await setupMember(page);
		await page.route(`**/api/wg/${FIXTURE_WG.shareCode}/recurring-expenses`, (route) => {
			if (route.request().method() === 'GET') {
				return route.fulfill({ json: { recurringExpenses: [recurringExpense] } });
			}
			return route.continue();
		});
		await page.route(`**/api/wg/${FIXTURE_WG.shareCode}/recurring-expenses/*`, (route) => {
			if (route.request().method() === 'DELETE') {
				return route.fulfill({ status: 500, json: { error: 'delete_failed' } });
			}
			return route.continue();
		});

		await navigateToFeature(page, `/wg/${FIXTURE_WG.shareCode}/recurring`);
		await dismissOnboarding(page);

		await page.getByRole('button', { name: /^Details öffnen: Netflix/ }).click();
		await page.getByRole('button', { name: 'Weitere Aktionen: Netflix' }).click();
		await page.getByRole('menuitem', { name: 'Löschen' }).click();
		await page.getByRole('alertdialog').getByRole('button', { name: 'Löschen' }).click();
		await expect(page.getByText('Netflix konnte nicht gelöscht werden').first()).toBeVisible();

		await page.getByRole('button', { name: 'Fixkosten hinzufügen' }).click();
		const dialog = page.getByRole('dialog', { name: 'Neue Fixkosten' });
		await expect(dialog).toBeVisible();
		await expect(dialog.getByText('konnte nicht gelöscht werden')).toHaveCount(0);
	});

	test('a rejected create submit focuses the first invalid field and keeps its message in view', async ({
		page,
	}) => {
		await page.setViewportSize({ width: 320, height: 568 });
		await setupMember(page);
		await page.route(`**/api/wg/${FIXTURE_WG.shareCode}/recurring-expenses`, (route) =>
			route.fulfill({ json: { recurringExpenses: [] } }),
		);

		await navigateToFeature(page, `/wg/${FIXTURE_WG.shareCode}/recurring`);
		await dismissOnboarding(page);

		await page.getByRole('button', { name: 'Fixkosten hinzufügen' }).click();
		const dialog = page.getByRole('dialog', { name: 'Neue Fixkosten' });
		await dialog.locator('#recurring-description').fill('Strom');
		await dialog.getByRole('button', { name: 'Fixkosten anlegen' }).click();

		await expect(dialog.locator('#recurring-amount')).toBeFocused();
		await expect(dialog.locator('#recurring-amount-error')).toBeInViewport();
	});

	test('a first due date out of range is rejected in the form without a request', async ({
		page,
	}) => {
		await setupMember(page);
		let posts = 0;
		await page.route(`**/api/wg/${FIXTURE_WG.shareCode}/recurring-expenses`, (route) => {
			if (route.request().method() === 'POST') {
				posts += 1;
				return route.fulfill({ status: 400, json: { error: 'due_date_invalid' } });
			}
			return route.fulfill({ json: { recurringExpenses: [] } });
		});

		await navigateToFeature(page, `/wg/${FIXTURE_WG.shareCode}/recurring`);
		await dismissOnboarding(page);

		await page.getByRole('button', { name: 'Fixkosten hinzufügen' }).click();
		const dialog = page.getByRole('dialog', { name: 'Neue Fixkosten' });
		await dialog.locator('#recurring-description').fill('Miete');
		await dialog.locator('#recurring-amount').fill('500');
		const backBookingNotice = dialog.getByText('Der Tag ist schon vorbei', { exact: false });
		const monthAgo = new Date(Date.now() - 30 * 86_400_000).toISOString().slice(0, 10);
		await dialog.locator('#recurring-next-due').fill(monthAgo);
		await expect(backBookingNotice).toBeVisible();
		await dialog.locator('#recurring-next-due').fill('2020-01-01');
		await expect(backBookingNotice).toHaveCount(0);
		await dialog.getByRole('button', { name: 'Fixkosten anlegen' }).click();

		await expect(dialog.locator('#recurring-next-due-error')).toHaveText(
			'Wähle ein Datum höchstens ein Jahr zurück und höchstens zehn Jahre voraus.',
		);
		await expect(dialog.locator('#recurring-next-due')).toHaveAttribute('aria-invalid', 'true');
		expect(posts).toBe(0);
	});
});

test.describe('fixed costs form on a narrow screen', () => {
	skipUnlessFixtures();

	test('the manual split keeps names and amounts apart up to 200% text', async ({ page }) => {
		const { shareCode, id, memberId } = FIXTURE_WG;
		await setupMember(page);
		await page.setViewportSize({ width: 320, height: 640 });
		await page.route(`**/api/wg/${shareCode}/members`, (route) =>
			route.fulfill({
				json: {
					members: [
						{ id: memberId, name: 'Alexandra von Hohenlohe-Waldberg', color: null, active: true },
						{ id, name: 'Maximilian-Wilhelm Demonstrationshausen', color: null, active: true },
					],
					viewerIsAdmin: false,
				},
			}),
		);
		await page.route(`**/api/wg/${shareCode}/recurring-expenses`, (route) =>
			route.fulfill({ json: { recurringExpenses: [] } }),
		);
		await navigateToFeature(page, `/wg/${shareCode}/recurring`);
		await dismissOnboarding(page);
		await page.getByRole('button', { name: 'Fixkosten hinzufügen' }).click();
		const dialog = page.getByRole('dialog', { name: 'Neue Fixkosten' });
		await dialog.getByRole('button', { name: 'Aufteilung ändern' }).click();
		await dialog.getByRole('button', { name: 'Manuell', exact: true }).click();
		const rows = dialog.locator('[data-slot="field"]:has(input[id^="recurring-share-"])');
		await expect(rows).toHaveCount(2);

		for (const rootFontSize of ['100%', '200%']) {
			await page.evaluate((size) => {
				document.documentElement.style.fontSize = size;
			}, rootFontSize);
			for (const width of [320, 360, 390]) {
				await page.setViewportSize({ width, height: 740 });
				const boxes = await rows.evaluateAll((elements) =>
					elements.map((row) => {
						const box = (selector: string) => {
							const rect = row.querySelector(selector)?.getBoundingClientRect();
							return (
								rect && { left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom }
							);
						};
						return { label: box('[data-slot="field-label"]'), amount: box('input') };
					}),
				);
				for (const { label, amount } of boxes) {
					if (!label || !amount) throw new Error('A share row has no name or no amount');
					const at = JSON.stringify({ width, rootFontSize, label, amount });
					expect(label.right - label.left, at).toBeGreaterThan(0);
					expect(amount.right, at).toBeLessThanOrEqual(width);
					expect(label.right <= amount.left + 1 || label.bottom <= amount.top + 1, at).toBe(true);
				}
				await expect(page.locator('html')).toHaveJSProperty('scrollWidth', width);
			}
		}
	});
});

test.describe('paused fixed cost in expenses', () => {
	skipUnlessFixtures();
	test.use({ hasTouch: true, isMobile: true });

	test('a paused overdue template offers no direct booking', async ({ page }) => {
		const template = (id: string, description: string, pausedAt: string | null) => ({
			id,
			description,
			category: 'leisure',
			amountCents: 1499,
			currency: 'EUR',
			paidByMemberId: FIXTURE_WG.memberId,
			intervalMonths: 1,
			nextDueAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
			lastCreatedAt: null,
			pausedAt,
			splits: [{ debtorMemberId: FIXTURE_WG.memberId, amountCents: 1499 }],
		});

		await setupMember(page);
		await page.route(`**/api/wg/${FIXTURE_WG.shareCode}/recurring-expenses`, (route) =>
			route.fulfill({
				json: {
					recurringExpenses: [
						template('recurring-aktiv', 'Strom', null),
						template('recurring-pause', 'Netflix', new Date().toISOString()),
					],
				},
			}),
		);

		await navigateToFeature(page, `/wg/${FIXTURE_WG.shareCode}/expenses?filter=recurring`);
		await dismissOnboarding(page);

		await expect(page.getByRole('button', { name: 'Erfassen: Strom' })).toBeVisible();
		await expect(page.getByText('pausiert', { exact: false }).first()).toBeVisible();
		await expect(page.getByRole('button', { name: 'Erfassen: Netflix' })).toHaveCount(0);
	});
});

test.describe('fixed-cost badge after booking', () => {
	skipUnlessFixtures();

	test('the sub-nav due count drops without a focus change once a fixed cost is booked', async ({
		page,
	}) => {
		const { shareCode } = FIXTURE_WG;
		const template = (nextDueAt: string) => ({
			id: 'recurring-strom',
			description: 'Strom',
			category: 'housing',
			amountCents: 4500,
			currency: 'EUR',
			paidByMemberId: FIXTURE_WG.memberId,
			intervalMonths: 1,
			nextDueAt,
			lastCreatedAt: null,
			pausedAt: null,
			updatedAt: new Date().toISOString(),
			splits: [{ debtorMemberId: FIXTURE_WG.memberId, amountCents: 4500 }],
		});
		const overdue = template(new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString());
		const advanced = template(new Date(Date.now() + 27 * 24 * 60 * 60 * 1000).toISOString());
		let booked = false;

		await setupMember(page);
		await page.route(`**/api/wg/${shareCode}/dashboard`, (route) =>
			route.fulfill({
				json: {
					balances: [],
					spendByDay: [],
					totalSpendByCurrency: {},
					weekSpendByCurrency: {},
					monthSpendByCurrency: {},
					openShoppingCount: 0,
					openShoppingTop: [],
					dueChores: [],
					activity: [],
					myOpenAnnouncements: [],
					dueRecurringExpenses: booked
						? []
						: [
								{
									id: overdue.id,
									description: overdue.description,
									amountCents: overdue.amountCents,
									currency: 'EUR',
									nextDueAt: overdue.nextDueAt,
								},
							],
					absentMembers: [],
					setup: {
						choreCount: 0,
						hasExpense: true,
						hasShoppingItem: true,
						hasAnnouncement: true,
						notificationsEnabled: false,
					},
				},
			}),
		);
		await page.route(`**/api/wg/${shareCode}/recurring-expenses`, (route) =>
			route.fulfill({ json: { recurringExpenses: [booked ? advanced : overdue] } }),
		);
		await page.route(`**/api/wg/${shareCode}/expenses`, (route) => {
			if (route.request().method() !== 'POST') return route.fallback();
			booked = true;
			return route.fulfill({
				status: 201,
				json: {
					expense: {
						id: 'expense-strom',
						description: 'Strom',
						amountCents: 4500,
						currency: 'EUR',
						paidByMemberId: FIXTURE_WG.memberId,
						createdAt: new Date().toISOString(),
						splits: [{ debtorMemberId: FIXTURE_WG.memberId, amountCents: 4500 }],
					},
					recurringExpense: advanced,
				},
			});
		});

		await navigateToFeature(page, `/wg/${shareCode}/expenses?filter=recurring`);
		await dismissOnboarding(page);
		await expect(page.getByRole('link', { name: 'Fixkosten, 1 fällig' })).toBeVisible();

		await page.getByRole('button', { name: 'Erfassen: Strom' }).click();

		await expect(page.getByRole('link', { name: 'Fixkosten, 0 fällig' })).toBeVisible({
			timeout: 5000,
		});
		await expect(page.getByRole('link', { name: 'Fixkosten, 1 fällig' })).toHaveCount(0);
	});
});
