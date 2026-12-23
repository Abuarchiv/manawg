// English debts, settlement and reminders page.
// Why: The open amounts, the settle sheets and /reminders must read as English at phone widths.

import { expect, type Page, test } from '@playwright/test';
import {
	dismissOnboarding,
	FIXTURE_WG,
	mockUnreadCount,
	navigateToFeature,
	setupMember,
	skipUnlessFixtures,
} from './support/helpers';
import { expectNoGermanChrome, expectNoHorizontalOverflow, setEnglishLocale } from './support/i18n';

const MINA_ID = '0ab8c8f2-5d03-4a84-aadc-4c5d7e8abf55';
const KAI_ID = '44444444-4444-4444-8444-444444444444';
const PAYMENT_ID = '55555555-5555-4555-8555-555555555555';
const BASE = `/wg/${FIXTURE_WG.shareCode}`;
const API = `**/api/wg/${FIXTURE_WG.shareCode}`;

const owedExpense = {
	id: 'expense-en-rent',
	paidByMemberId: FIXTURE_WG.memberId,
	amountCents: 2000,
	currency: 'EUR',
	description: 'Rent',
	category: 'housing',
	occurredAt: '2026-09-01T10:00:00.000Z',
	splits: [
		{
			id: 'split-en-rent',
			expenseId: 'expense-en-rent',
			debtorMemberId: MINA_ID,
			amountCents: 1000,
			settledAt: null,
		},
	],
};

async function mockExpenses(page: Page, payments: unknown[] = []): Promise<void> {
	await page.route(`${API}/expenses`, (route) =>
		route.request().method() === 'GET'
			? route.fulfill({ json: { expenses: [owedExpense], payments } })
			: route.continue(),
	);
}

test.describe('English debts and reminders', () => {
	skipUnlessFixtures();

	for (const width of [320, 390]) {
		for (const colorScheme of ['light', 'dark'] as const) {
			test(`the reminders page reads English at ${width}px ${colorScheme}`, async ({
				context,
				page,
				baseURL,
			}) => {
				await setEnglishLocale(context, baseURL ?? 'http://localhost:3112');
				await page.setViewportSize({ width, height: 780 });
				await page.emulateMedia({ colorScheme });
				await setupMember(page);
				await mockExpenses(page);
				await page.route(`${API}/reminders`, (route) =>
					route.fulfill({
						json: {
							reminders: [
								{
									id: 'reminder-en-1',
									debtorMemberId: MINA_ID,
									creditorMemberId: FIXTURE_WG.memberId,
									amountCents: 1000,
									currency: 'EUR',
									channel: 'push',
									sentAt: new Date(Date.now() - 72 * 3_600_000).toISOString(),
									oldestDebtAgeDays: 3,
								},
							],
						},
					}),
				);
				await navigateToFeature(page, `${BASE}/reminders`);
				await dismissOnboarding(page);

				await expect(page.locator('html')).toHaveAttribute('lang', 'en-GB');
				await expect(page.getByRole('heading', { level: 1, name: 'Reminders' })).toBeAttached();
				await expect(page.getByRole('heading', { name: 'Mina owes you' })).toBeVisible();
				await expect(page.getByText('€10.00').first()).toBeVisible();
				await expect(page.getByText('For “Rent”', { exact: true })).toBeVisible();
				await expect(page.getByText('What Mina reads')).toBeVisible();
				await expect(page.getByText(/^€10\.00 to .+, open for \d+ days\.$/)).toBeVisible();
				await expect(
					page.getByRole('button', { name: 'Remind Mina about €10.00', exact: true }),
				).toBeVisible();
				await expect(page.getByRole('heading', { name: 'Recent reminders' })).toBeVisible();
				await expect(
					page.getByRole('region', { name: 'Recent reminders' }).getByRole('listitem'),
				).toContainText('3 days ago');

				await expectNoGermanChrome(page);
				await expectNoHorizontalOverflow(page);
			});

			test(`open amounts and balances read English at ${width}px ${colorScheme}`, async ({
				context,
				page,
				baseURL,
			}) => {
				await setEnglishLocale(context, baseURL ?? 'http://localhost:3112');
				await page.setViewportSize({ width, height: 780 });
				await page.emulateMedia({ colorScheme });
				await setupMember(page);
				await mockExpenses(page, [
					{
						id: PAYMENT_ID,
						fromMemberId: MINA_ID,
						toMemberId: FIXTURE_WG.memberId,
						amountCents: 400,
						currency: 'EUR',
						completedAt: '2026-09-02T10:00:00.000Z',
					},
				]);
				// Three members: the balance list only shows from the third member on.
				await page.route(`${API}/members`, (route) =>
					route.fulfill({
						json: {
							members: [
								{ id: FIXTURE_WG.memberId, name: 'Jonas', color: null, active: true },
								{ id: MINA_ID, name: 'Mina', color: null, active: true },
								{ id: KAI_ID, name: 'Kai', color: null, active: true },
							],
							viewerIsAdmin: false,
						},
					}),
				);
				await page.route(`${API}/recurring-expenses`, (route) =>
					route.fulfill({ json: { recurringExpenses: [] } }),
				);
				await page.route(`${API}/dashboard`, (route) =>
					route.fulfill({
						json: { openShoppingCount: 0, dueChores: [], dueRecurringExpenses: [] },
					}),
				);
				await mockUnreadCount(page, `/api/wg/${FIXTURE_WG.shareCode}`);
				await navigateToFeature(page, `${BASE}/expenses`);
				await dismissOnboarding(page);

				await expect(page.getByRole('heading', { name: 'Mina owes you €6.00' })).toBeVisible();
				await expect(
					page.getByRole('button', { name: /^Settle up: Mina to .+, €6\.00$/ }),
				).toBeVisible();
				await expect(page.getByRole('button', { name: /^Remind/ })).toBeVisible();
				await expectNoGermanChrome(page);
				await expectNoHorizontalOverflow(page);

				await page.getByRole('button', { name: 'More about expenses' }).click();
				await expect(page.getByRole('menuitem', { name: 'Reminders' })).toBeVisible();
				await expect(page.getByRole('menuitem', { name: 'Statement' })).toBeVisible();
				await expect(page.getByRole('menuitem', { name: 'Cash payments' })).toBeVisible();
				await page.getByRole('menuitem', { name: 'Balances' }).click();
				const sheet = page.getByRole('dialog', { name: 'Balances in the flat' });
				const balances = sheet.getByRole('list', { name: 'Balance per member' });
				await expect(balances).toBeVisible();
				await expect(balances.getByRole('listitem').filter({ hasText: 'Mina' })).toContainText(
					'owes €6.00',
				);
				await expect(balances.getByRole('listitem').filter({ hasText: 'Kai' })).toContainText(
					'settled',
				);
				await expect(sheet.getByRole('link', { name: 'Statement' })).toBeVisible();
				await expectNoGermanChrome(page);
			});
		}
	}

	test('the settle sheet, its error and the reversal read English', async ({
		context,
		page,
		baseURL,
	}) => {
		await setEnglishLocale(context, baseURL ?? 'http://localhost:3112');
		await page.setViewportSize({ width: 390, height: 780 });
		await setupMember(page);
		await mockExpenses(page, [
			{
				id: PAYMENT_ID,
				fromMemberId: MINA_ID,
				toMemberId: FIXTURE_WG.memberId,
				amountCents: 400,
				currency: 'EUR',
				completedAt: '2026-09-02T10:00:00.000Z',
			},
		]);
		await page.route(`${API}/recurring-expenses`, (route) =>
			route.fulfill({ json: { recurringExpenses: [] } }),
		);
		await page.route(`${API}/dashboard`, (route) =>
			route.fulfill({ json: { openShoppingCount: 0, dueChores: [], dueRecurringExpenses: [] } }),
		);
		await mockUnreadCount(page, `/api/wg/${FIXTURE_WG.shareCode}`);
		await page.route(`${API}/expenses/settle-batch*`, (route) =>
			route.request().method() === 'GET'
				? route.fulfill({
						json: {
							currency: 'EUR',
							netCents: 600,
							settleableCents: 600,
							remainingCents: 0,
							splits: [{ id: 'split-en-rent', expenseId: owedExpense.id, amountCents: 600 }],
						},
					})
				: route.fulfill({
						status: 409,
						json: { error: 'settlement_changed', code: 'settlement_changed' },
					}),
		);
		await navigateToFeature(page, `${BASE}/expenses`);
		await dismissOnboarding(page);

		await page.getByRole('button', { name: /^Settle up: Mina to / }).click();
		const dialog = page.getByRole('dialog', { name: 'Record payment' });
		await expect(dialog.getByText('Mina to you')).toBeVisible();
		await expect(
			dialog.getByText('Only record what has already been paid. ManaWG does not transfer money.'),
		).toBeVisible();
		await expect(dialog.getByText('1 expense', { exact: true })).toBeVisible();
		await dialog.getByRole('button', { name: 'Show 1 expense' }).click();
		await expect(dialog.getByRole('list', { name: 'Expenses covered' })).toContainText('Rent');
		await dialog.getByRole('button', { name: 'Mark €6.00 as paid' }).click();
		await expect(
			page
				.getByText('The open amounts have changed. Check the payment again before you record it.')
				.first(),
		).toBeVisible();

		await page.getByRole('dialog').getByRole('button', { name: 'Close', exact: true }).click();
		await page.getByRole('button', { name: 'More about expenses' }).click();
		await page.getByRole('menuitem', { name: 'Cash payments' }).click();
		await page
			.getByRole('dialog', { name: 'Cash payments', exact: true })
			.getByRole('button', { name: /^Mina to you .*€4\.00$/ })
			.click();
		const payment = page.getByRole('dialog', { name: 'Cash payment', exact: true });
		await payment.getByRole('button', { name: /^Reverse: €4\.00 from Mina to / }).click();
		const reverse = page.getByRole('dialog', { name: 'Reverse cash payment?' });
		await expect(reverse).toBeVisible();
		await expect(reverse).toContainText('The cash payment of €4.00 from Mina to');
		await expect(reverse).toContainText('the amount is open again');
		await expect(reverse.getByRole('button', { name: 'Reverse' })).toBeVisible();
	});

	test('sending a reminder confirms in English', async ({ context, page, baseURL }) => {
		await setEnglishLocale(context, baseURL ?? 'http://localhost:3112');
		await page.setViewportSize({ width: 390, height: 780 });
		await setupMember(page);
		await mockExpenses(page);
		await page.route(`${API}/reminders`, (route) =>
			route.request().method() === 'POST'
				? route.fulfill({ status: 201, json: { reminder: { id: 'reminder-new' }, warning: null } })
				: route.fulfill({ json: { reminders: [] } }),
		);
		await navigateToFeature(page, `${BASE}/reminders`);
		await dismissOnboarding(page);

		await page.getByRole('button', { name: 'Remind Mina about €10.00' }).click();
		await expect(page.getByText('Reminder sent to Mina.')).toBeVisible();
	});

	for (const rejection of [
		{ status: 429, error: 'reminder_cooldown', label: /^Reminded, possible again in \d+ days?$/ },
		{ status: 403, error: 'debtor_opted_out', label: 'Prefers no reminders' },
	]) {
		test(`a rejected reminder (${rejection.error}) reads English`, async ({
			context,
			page,
			baseURL,
		}) => {
			await setEnglishLocale(context, baseURL ?? 'http://localhost:3112');
			await page.setViewportSize({ width: 390, height: 780 });
			await setupMember(page);
			await mockExpenses(page);
			// After the rejected POST the page reloads the history: a cooldown shows up there as the recent reminder.
			let posted = false;
			await page.route(`${API}/reminders`, (route) => {
				if (route.request().method() === 'POST') {
					posted = true;
					return route.fulfill({
						status: rejection.status,
						json: { error: rejection.error, code: rejection.error },
					});
				}
				const reminders =
					posted && rejection.error === 'reminder_cooldown'
						? [
								{
									id: 'reminder-en-recent',
									debtorMemberId: MINA_ID,
									creditorMemberId: FIXTURE_WG.memberId,
									amountCents: 1000,
									currency: 'EUR',
									channel: 'push',
									sentAt: new Date().toISOString(),
									oldestDebtAgeDays: 3,
								},
							]
						: [];
				return route.fulfill({ json: { reminders } });
			});
			await navigateToFeature(page, `${BASE}/reminders`);
			await dismissOnboarding(page);

			await page.getByRole('button', { name: 'Remind Mina about €10.00' }).click();
			await expect(page.getByText(rejection.label)).toBeVisible();
			await expect(page.getByRole('button', { name: /^Remind Mina/ })).toHaveCount(0);
			await expectNoGermanChrome(page);
		});
	}
});
