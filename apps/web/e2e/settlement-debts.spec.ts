// Debt overview, reminders, settle errors and dashboard balance consistency.
// Why: Dashboard, debt list and settlement must agree to the cent.

import { expect, test } from '@playwright/test';
import {
	balanceTotalsFromRows,
	computeMemberBalances,
} from '../src/composition/dashboard-balances';
import { getDebtOverview } from '../src/features/expenses/debt-overview';
import {
	buildSettlementSummary,
	computeDirectDebts,
} from '../src/features/expenses/debt-reduction';
import {
	dismissOnboarding,
	FIXTURE_WG,
	mockUnreadCount,
	navigateToFeature,
	setupMember,
	skipUnlessFixtures,
	tuple,
} from './support/helpers';

test.describe('debt overview', () => {
	const outgoing = { fromId: 'me', fromName: 'Alex', toId: 'lisa', toName: 'Lisa', cents: 1200 };
	const incoming = { fromId: 'lisa', fromName: 'Lisa', toId: 'me', toName: 'Alex', cents: 1200 };
	const other = { fromId: 'ben', fromName: 'Ben', toId: 'sara', toName: 'Sara', cents: 2500 };

	test('reciprocal open expenses cancel without resurfacing as transfer demands', () => {
		const members = [
			{ id: 'me', name: 'Alex', color: null },
			{ id: 'lisa', name: 'Lisa', color: null },
		];
		const expenses = [
			{
				paidByMemberId: 'me',
				splits: [{ debtorMemberId: 'lisa', amountCents: 1200, settledAt: null }],
			},
			{
				paidByMemberId: 'lisa',
				splits: [{ debtorMemberId: 'me', amountCents: 1200, settledAt: null }],
			},
		];
		const summary = buildSettlementSummary(expenses, members);
		expect(getDebtOverview(computeDirectDebts(expenses, members), 'me', summary)).toEqual({
			personal: [],
			others: [],
		});
		expect(expenses.every((expense) => expense.splits[0]?.settledAt === null)).toBe(true);
	});

	test('incoming and outgoing personal transfers are separated from other residents', () => {
		expect(getDebtOverview([other, outgoing, incoming], 'me')).toEqual({
			personal: [outgoing, incoming],
			others: [other],
		});
	});

	test('uninvolved residents have no personal demand', () => {
		expect(getDebtOverview([other], 'me')).toEqual({ personal: [], others: [other] });
	});

	test('a provided simplified result is authoritative even without direct debts', () => {
		expect(
			getDebtOverview([], 'me', {
				simplified: [outgoing],
			}).personal,
		).toEqual([outgoing]);
	});
});

test.describe('open payments and balances', () => {
	skipUnlessFixtures();

	test('keeps finance actions and balances keyboard-operable at phone sizes', async ({
		page,
	}, testInfo) => {
		const { shareCode, memberId } = FIXTURE_WG;
		const otherMemberId = '11111111-1111-4111-8111-111111111111';
		const kaiMemberId = '44444444-4444-4444-8444-444444444444';
		const longMemberName = 'A'.repeat(80);
		await setupMember(page);
		await page.route(`**/api/wg/${shareCode}/members`, (route) =>
			route.fulfill({
				json: {
					members: [
						{ id: memberId, name: 'Abu', color: null, active: true },
						{ id: otherMemberId, name: longMemberName, color: null, active: true },
						{ id: kaiMemberId, name: 'Kai', color: null, active: true },
					],
					viewerIsAdmin: false,
				},
			}),
		);
		await page.route(`**/api/wg/${shareCode}/expenses`, (route) =>
			route.fulfill({
				json: {
					expenses: [
						{
							id: 'expense-rent',
							paidByMemberId: memberId,
							amountCents: 2000,
							currency: 'EUR',
							description: 'Miete',
							occurredAt: '2026-09-01T10:00:00.000Z',
							splits: [
								{
									id: 'split-rent',
									expenseId: 'expense-rent',
									debtorMemberId: otherMemberId,
									amountCents: 1000,
									settledAt: null,
								},
							],
						},
						{
							id: 'expense-chf',
							paidByMemberId: memberId,
							amountCents: 24690,
							currency: 'CHF',
							description: 'Stromnachzahlung Oktober',
							occurredAt: '2026-09-02T10:00:00.000Z',
							splits: [
								{
									id: 'split-chf',
									expenseId: 'expense-chf',
									debtorMemberId: otherMemberId,
									amountCents: 12345,
									settledAt: null,
								},
							],
						},
					],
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

		// The sum of the largest debt is the heading; every open payment follows below it.
		const headline = page.getByRole('heading', { name: /schuldet dir/ });
		await expect(headline).toContainText('123,45');
		const debtList = page.getByRole('list', { name: 'Offene Zahlungen' });
		await expect(debtList).toBeVisible();
		const headlinePrecedesDebtsInDom = await headline.evaluate((node) => {
			const debt = document.querySelector('[aria-labelledby="open-payments-heading"] li');
			return debt
				? Boolean(node.compareDocumentPosition(debt) & Node.DOCUMENT_POSITION_FOLLOWING)
				: false;
		});
		expect(headlinePrecedesDebtsInDom).toBe(true);
		const debts = debtList.getByRole('listitem');
		await expect(debts).toHaveCount(2);
		const secondaryDebt = debts.nth(1);
		// The name tells the payments apart: who pays whom, and how much.
		const settleButton = secondaryDebt.getByRole('button', {
			name: /^Ausgleichen: A+ an Abu, 10,00\s€$/,
		});
		const firstSettleButton = debts.nth(0).getByRole('button', { name: /^Ausgleichen: / });
		await expect(settleButton).toBeVisible();
		await firstSettleButton.focus();
		await page.keyboard.press('Tab');
		await expect(settleButton).toBeFocused();
		await expect
			.poll(() => settleButton.evaluate((node) => node.matches(':focus-visible')))
			.toBe(true);
		// Several people owe money: one way to remind them all instead of one per row.
		await expect(page.getByRole('link', { name: 'Erinnern', exact: true })).toHaveAttribute(
			'href',
			`/wg/${shareCode}/reminders`,
		);

		// With three or more members everybody's balance is one tap away, in words instead of a sign.
		const openMore = page.getByRole('button', { name: 'Mehr zu Ausgaben' });
		const balances = page.getByRole('dialog', { name: 'Salden der WG' });
		const balanceList = balances.getByRole('list', { name: 'Saldo pro Mitglied' });
		const chfBalance = balanceList
			.getByRole('listitem')
			.filter({ hasText: longMemberName })
			.filter({ hasText: 'CHF' });
		await openMore.focus();
		await page.keyboard.press('Enter');
		await page.getByRole('menuitem', { name: 'Salden der WG' }).focus();
		await page.keyboard.press('Enter');
		await expect(balanceList).toBeVisible();
		await expect(balanceList.getByRole('listitem').filter({ hasText: 'Kai' })).toContainText(
			'ausgeglichen',
		);
		await expect(chfBalance).toHaveCount(1);
		await expect(chfBalance).toContainText('schuldet');

		for (const theme of ['light', 'dark'] as const) {
			await page.emulateMedia({ colorScheme: theme });
			for (const width of [320, 360, 390]) {
				await page.setViewportSize({ width, height: 844 });
				await page.evaluate(() => {
					document.documentElement.style.setProperty('font-size', '200%', 'important');
				});
				const metrics = await chfBalance.evaluate((row) => {
					const [name, amount] = row.querySelectorAll<HTMLElement>(
						':scope > span:last-child > span:first-child > span',
					);
					if (!name || !amount) throw new Error('Balance row layout is incomplete');
					const nameRect = name.getBoundingClientRect();
					const amountRect = amount.getBoundingClientRect();
					const rowRect = row.getBoundingClientRect();
					return {
						nameWidth: nameRect.width,
						nameClipped: name.scrollWidth > name.clientWidth + 1,
						nameRight: nameRect.right,
						rowLeft: rowRect.left,
						rowRight: rowRect.right,
						amountLeft: amountRect.left,
						amountRight: amountRect.right,
					};
				});
				const at = `${width}px / ${theme}`;
				expect(metrics.nameWidth, `${at}: member name must have visible width`).toBeGreaterThan(32);
				expect(metrics.nameClipped, `${at}: member name must not be clipped`).toBe(false);
				expect(metrics.nameRight, `${at}: member name extends beyond its row`).toBeLessThanOrEqual(
					metrics.rowRight + 1,
				);
				expect(
					metrics.amountLeft,
					`${at}: balance amount starts outside its row`,
				).toBeGreaterThanOrEqual(metrics.rowLeft - 1);
				expect(
					metrics.amountRight,
					`${at}: balance amount extends beyond its row`,
				).toBeLessThanOrEqual(metrics.rowRight + 1);
				await page.screenshot({
					path: testInfo.outputPath(`balances-${width}-${theme}.png`),
					animations: 'disabled',
				});
			}
		}
		await balances.getByRole('button', { name: 'Schließen', exact: true }).click();
		await expect(balances).toBeHidden();

		for (const theme of ['light', 'dark'] as const) {
			await page.emulateMedia({ colorScheme: theme });
			for (const textScale of ['100%', '200%'] as const) {
				await page.evaluate((fontSize) => {
					document.documentElement.style.setProperty('font-size', fontSize, 'important');
				}, textScale);
				for (const width of [320, 360, 390]) {
					await page.setViewportSize({ width, height: 844 });
					const settle = await settleButton.evaluate((element) => {
						const buttonRect = element.getBoundingClientRect();
						const contentRange = document.createRange();
						contentRange.selectNodeContents(element);
						const contentRect = contentRange.getBoundingClientRect();
						const hitTarget = getComputedStyle(element, '::after');
						return {
							left: buttonRect.left,
							right: buttonRect.right,
							contentFits:
								contentRect.left >= buttonRect.left - 1 &&
								contentRect.right <= buttonRect.right + 1,
							touchWidth: Number.parseFloat(hitTarget.minWidth),
							touchHeight: Number.parseFloat(hitTarget.height),
						};
					});
					const layout = await page.evaluate(() => ({
						viewport: document.documentElement.clientWidth,
						scroll: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth),
					}));
					const at = `${width}px / ${textScale} / ${theme}`;

					expect(settle.contentFits, `${at}: settlement text clips`).toBe(true);
					expect(settle.left, `${at}: button starts outside`).toBeGreaterThanOrEqual(0);
					expect(settle.right, `${at}: button ends outside`).toBeLessThanOrEqual(width);
					expect(layout.scroll, `${at}: page overflows horizontally`).toBeLessThanOrEqual(
						layout.viewport,
					);
					expect(settle.touchWidth).toBeGreaterThanOrEqual(44);
					expect(settle.touchHeight).toBeGreaterThanOrEqual(44);
				}
			}
		}

		await page.getByRole('button', { name: 'Mehr zu Ausgaben' }).focus();
		await page.keyboard.press('Enter');
		const reminderLink = page.getByRole('menuitem', { name: 'Erinnerungen' });
		await expect(reminderLink).toHaveAttribute('href', `/wg/${shareCode}/reminders`);
		await reminderLink.focus();
		await page.keyboard.press('Enter');
		await expect(page).toHaveURL(new RegExp(`/wg/${shareCode}/reminders$`));
	});
});

test.describe('debt settle error notice', () => {
	skipUnlessFixtures();
	test.use({ hasTouch: true, isMobile: true });

	const MINA_ID = '0ab8c8f2-5d03-4a84-aadc-4c5d7e8abf55';

	test('two members need no balance list; the sheet offers one action unless cash differs', async ({
		page,
	}) => {
		const { shareCode, memberId } = FIXTURE_WG;
		let release: () => void = () => undefined;
		const gate = new Promise<void>((resolve) => {
			release = resolve;
		});
		let netCents = 1000;

		await setupMember(page);
		await page.route(`**/api/wg/${shareCode}/expenses`, (route) =>
			route.fulfill({
				json: {
					expenses: [
						{
							id: 'expense-rent',
							paidByMemberId: memberId,
							amountCents: 2000,
							currency: 'EUR',
							description: 'Miete',
							occurredAt: '2026-09-01T10:00:00.000Z',
							splits: [
								{
									id: 'split-rent',
									expenseId: 'expense-rent',
									debtorMemberId: MINA_ID,
									amountCents: 1000,
									settledAt: null,
								},
							],
						},
					],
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
		await page.route(`**/api/wg/${shareCode}/expenses/settle-batch*`, async (route) => {
			await gate;
			return route.fulfill({
				json: {
					currency: 'EUR',
					netCents,
					settleableCents: 1000,
					remainingCents: netCents - 1000,
					splits: [{ id: 'split-rent', expenseId: 'expense-rent', amountCents: 1000 }],
				},
			});
		});

		await navigateToFeature(page, `/wg/${shareCode}/expenses`);
		await dismissOnboarding(page);
		const settle = page.getByRole('button', { name: /^Ausgleichen: Mina an .+, 10,00\s€$/ });
		await expect(settle).toBeVisible();
		await page.getByRole('button', { name: 'Mehr zu Ausgaben' }).click();
		await expect(page.getByRole('menuitem', { name: 'Abrechnung' })).toBeVisible();
		await expect(page.getByRole('menuitem', { name: 'Salden der WG' })).toHaveCount(0);
		await page.keyboard.press('Escape');

		// The sheet opens at once; its confirm button stays disabled until the preview arrived.
		await settle.click();
		const dialog = page.getByRole('dialog', { name: 'Zahlung eintragen' });
		await expect(dialog).toBeVisible();
		await expect(dialog.getByRole('button', { name: /Prüft/ })).toBeDisabled();
		// Closing mid-load frees the button on the page at once.
		await dialog.getByRole('button', { name: 'Schließen', exact: true }).click();
		await expect(dialog).not.toBeVisible();
		await expect(settle).toBeEnabled();
		await settle.click();
		await expect(dialog).toBeVisible();
		release();

		// Equal amounts: nothing to choose, the covered expenses one tap away.
		await expect(
			dialog.getByRole('button', { name: '10,00 € als bezahlt eintragen' }),
		).toBeVisible();
		await expect(dialog.getByRole('button', { name: /bar eintragen/ })).toHaveCount(0);
		await expect(dialog.getByText('ManaWG überweist kein Geld')).toBeVisible();
		const shares = dialog.getByRole('list', { name: 'Enthaltene Ausgaben' });
		await expect(shares).toHaveCount(0);
		await dialog.getByRole('button', { name: '1 Ausgabe anzeigen' }).click();
		await expect(shares).toContainText('Miete');
		await dialog.getByRole('button', { name: 'Schließen', exact: true }).click();
		await expect(dialog).not.toBeVisible();

		// A larger net balance adds a choice and starts with the full amount. The button records the amount
		// that is shown, the line below it names what is open afterwards, and the expenses belong to the part.
		netCents = 1500;
		await settle.click();
		await expect(dialog.getByRole('button', { name: /^15,00\s€ bar eintragen$/ })).toBeVisible();
		await expect(dialog.getByRole('radio', { name: /Ganzer Betrag.*15,00\s€/ })).toBeChecked();
		await expect(dialog.getByText('Danach ist bei Mina nichts mehr offen')).toBeVisible();
		await expect(dialog.getByText('1 Ausgabe im Teilbetrag')).toHaveCount(0);
		// Hovering waits until the sheet has come to rest.
		await dialog.getByRole('button', { name: /^15,00\s€ bar eintragen$/ }).hover();
		await dialog.getByRole('radio', { name: /Teilbetrag.*10,00\s€/ }).check({ force: true });
		await expect(dialog.getByText('1 Ausgabe im Teilbetrag')).toBeVisible();
		await expect(
			dialog.getByRole('button', { name: '10,00 € als bezahlt eintragen' }),
		).toBeVisible();
		await expect(dialog.getByRole('button', { name: /bar eintragen/ })).toHaveCount(0);
		await expect(dialog.getByText(/^Danach sind bei Mina noch 5,00\s€ offen$/)).toBeVisible();
		await expect(dialog.getByRole('button', { name: '1 Ausgabe anzeigen' })).toBeVisible();
	});

	test('closing the payment sheet clears a failed settle attempt error', async ({ page }) => {
		const { shareCode, memberId } = FIXTURE_WG;

		await setupMember(page);
		await page.route(`**/api/wg/${shareCode}/expenses`, (route) =>
			route.fulfill({
				json: {
					expenses: [
						{
							id: 'expense-rent',
							paidByMemberId: memberId,
							amountCents: 2000,
							currency: 'EUR',
							description: 'Miete',
							occurredAt: '2026-09-01T10:00:00.000Z',
							splits: [
								{
									id: 'split-rent',
									expenseId: 'expense-rent',
									debtorMemberId: MINA_ID,
									amountCents: 1000,
									settledAt: null,
								},
							],
						},
					],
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
		await page.route(`**/api/wg/${shareCode}/expenses/settle-batch*`, (route) => {
			if (route.request().method() === 'GET') {
				return route.fulfill({
					json: {
						currency: 'EUR',
						netCents: 1000,
						settleableCents: 1000,
						remainingCents: 0,
						splits: [{ id: 'split-rent', expenseId: 'expense-rent', amountCents: 1000 }],
					},
				});
			}
			return route.fulfill({ status: 500, json: { error: 'server_error' } });
		});

		await navigateToFeature(page, `/wg/${shareCode}/expenses`);
		await dismissOnboarding(page);

		await page.getByRole('button', { name: /^Ausgleichen: / }).click();
		const dialog = page.getByRole('dialog', { name: 'Zahlung eintragen' });
		await expect(dialog).toBeVisible();

		await dialog.getByRole('button', { name: /als bezahlt eintragen/i }).click();
		await expect(
			dialog.getByText('Zahlung konnte nicht eingetragen werden', { exact: false }),
		).toBeVisible();

		await dialog.getByRole('button', { name: 'Schließen', exact: true }).click();
		await expect(dialog).not.toBeVisible();
		await expect(
			page.getByText('Zahlung konnte nicht eingetragen werden', { exact: false }),
		).toHaveCount(0);
	});
});

test.describe('dashboard balance consistency', () => {
	const memberA = '11111111-1111-4111-8111-111111111111';
	const memberB = '22222222-2222-4222-8222-222222222222';
	const memberC = '33333333-3333-4333-8333-333333333333';

	const members = [
		{ id: memberA, name: 'Anna', color: null },
		{ id: memberB, name: 'Ben', color: null },
		{ id: memberC, name: 'Cem', color: null },
	];

	type DashboardExpense = {
		id: string;
		paidByMemberId: string;
		amountCents: number;
	};

	type DashboardSplit = {
		expenseId: string;
		debtorMemberId: string;
		amountCents: number;
		settledAt: Date | null;
	};

	type Payment = {
		fromMemberId: string;
		toMemberId: string;
		amountCents: number;
		currency: string;
	};

	function expense(id: string, paidByMemberId: string, amountCents = 3_000): DashboardExpense {
		return { id, paidByMemberId, amountCents };
	}

	function split(
		expenseId: string,
		debtorMemberId: string,
		amountCents: number,
		settledAt: Date | null = null,
	): DashboardSplit {
		return { expenseId, debtorMemberId, amountCents, settledAt };
	}

	function dashboardBalances(
		expenses: DashboardExpense[],
		splits: DashboardSplit[],
		payments: Payment[] = [],
	) {
		const { payerTotals, openDebts } = balanceTotalsFromRows(expenses, splits);
		return computeMemberBalances(members, payerTotals, openDebts, payments);
	}
	test.describe('Dashboard balance consistency', () => {
		test('matches expected balances for an unsettled three-person expense', () => {
			const currentExpense = expense('expense-unpaid', memberA);
			const actual = dashboardBalances(
				[currentExpense],
				[
					split(currentExpense.id, memberA, 1_000),
					split(currentExpense.id, memberB, 1_000),
					split(currentExpense.id, memberC, 1_000),
				],
			);

			expect(
				actual.map(({ paidCents, owedCents, balanceCents }) => ({
					paidCents,
					owedCents,
					balanceCents,
				})),
			).toEqual([
				{ paidCents: 3_000, owedCents: 1_000, balanceCents: 2_000 },
				{ paidCents: 0, owedCents: 1_000, balanceCents: -1_000 },
				{ paidCents: 0, owedCents: 1_000, balanceCents: -1_000 },
			]);
		});

		test('matches expected balances for partial and full settlement', () => {
			const currentExpense = expense('expense-settlement', memberA);
			const splits = [
				split(currentExpense.id, memberA, 1_000),
				split(currentExpense.id, memberB, 1_000),
				split(currentExpense.id, memberC, 1_000),
			];

			const [splitA, splitB, splitC] = tuple(splits, 3);
			const partialSplits = [splitA, { ...splitB, settledAt: new Date() }, splitC];
			const partial = dashboardBalances([currentExpense], partialSplits);
			expect(
				partial.map(({ paidCents, owedCents, balanceCents }) => ({
					paidCents,
					owedCents,
					balanceCents,
				})),
			).toEqual([
				{ paidCents: 3_000, owedCents: 1_000, balanceCents: 1_000 },
				{ paidCents: 0, owedCents: 0, balanceCents: 0 },
				{ paidCents: 0, owedCents: 1_000, balanceCents: -1_000 },
			]);
			const full = dashboardBalances(
				[currentExpense],
				splits.map((current) => ({ ...current, settledAt: new Date() })),
			);
			expect(
				full.map(({ paidCents, owedCents, balanceCents }) => ({
					paidCents,
					owedCents,
					balanceCents,
				})),
			).toEqual([
				{ paidCents: 3_000, owedCents: 0, balanceCents: 0 },
				{ paidCents: 0, owedCents: 0, balanceCents: 0 },
				{ paidCents: 0, owedCents: 0, balanceCents: 0 },
			]);
		});

		test('keeps own shares neutral and applies completed cash payments', () => {
			const ownExpense = expense('expense-own', memberA);
			const own = dashboardBalances([ownExpense], [split(ownExpense.id, memberA, 3_000)]);
			expect(
				own.map(({ paidCents, owedCents, balanceCents }) => ({
					paidCents,
					owedCents,
					balanceCents,
				})),
			).toEqual([
				{ paidCents: 3_000, owedCents: 3_000, balanceCents: 0 },
				{ paidCents: 0, owedCents: 0, balanceCents: 0 },
				{ paidCents: 0, owedCents: 0, balanceCents: 0 },
			]);

			const sharedExpense = expense('expense-paid', memberA);
			const transferred = dashboardBalances(
				[sharedExpense],
				[
					split(sharedExpense.id, memberA, 1_000),
					split(sharedExpense.id, memberB, 1_000),
					split(sharedExpense.id, memberC, 1_000),
				],
				[{ fromMemberId: memberB, toMemberId: memberA, amountCents: 1_000, currency: 'EUR' }],
			);
			expect(
				transferred.map(({ paidCents, owedCents, balanceCents }) => ({
					paidCents,
					owedCents,
					balanceCents,
				})),
			).toEqual([
				{ paidCents: 3_000, owedCents: 2_000, balanceCents: 1_000 },
				{ paidCents: 1_000, owedCents: 1_000, balanceCents: 0 },
				{ paidCents: 0, owedCents: 1_000, balanceCents: -1_000 },
			]);
		});
	});
});
