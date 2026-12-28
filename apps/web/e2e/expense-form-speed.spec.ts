// Expense form speed: amount first, category pictures, focus on the amount, impact toast.
// Why: adding an expense is the daily action; a prefill from shopping should need an amount and Enter.

import { expect, type Page, test } from '@playwright/test';
import {
	dismissOnboarding,
	FIXTURE_WG,
	mockUnreadCount,
	navigateToFeature,
	setupMember,
	skipUnlessFixtures,
} from './support/helpers';

skipUnlessFixtures();

const { shareCode, memberId, memberName } = FIXTURE_WG;
const API = `/api/wg/${shareCode}`;
const MINA = { id: 'e2e-member-mina', name: 'Mina', color: null, active: true };
const NOW = new Date().toISOString();

function pastExpense(description: string, category: string) {
	return {
		id: `past-${description}`,
		paidByMemberId: memberId,
		amountCents: 500,
		currency: 'EUR',
		description,
		category,
		imageUrl: null,
		occurredAt: NOW,
		createdAt: NOW,
		updatedAt: NOW,
		splits: [
			{ id: `s-${description}`, debtorMemberId: memberId, amountCents: 500, settledAt: null },
		],
	};
}

async function mockWg(
	page: Page,
	expenses: unknown[],
): Promise<{ posts: Array<Record<string, unknown>> }> {
	const posts: Array<Record<string, unknown>> = [];
	await setupMember(page);
	await page.route(`**${API}/members`, (route) =>
		route.fulfill({
			json: {
				members: [{ id: memberId, name: memberName, color: null, active: true }, MINA],
				viewerIsAdmin: false,
			},
		}),
	);
	await page.route(`**${API}/expenses`, async (route) => {
		if (route.request().method() !== 'POST') {
			return route.fulfill({ json: { expenses, payments: [] } });
		}
		const body = route.request().postDataJSON() as Record<string, unknown>;
		posts.push(body);
		const splits = body.splits as Array<{ debtorMemberId: string; amountCents: number }>;
		return route.fulfill({
			json: {
				expense: {
					...body,
					id: 'created',
					currency: 'EUR',
					occurredAt: NOW,
					createdAt: NOW,
					updatedAt: NOW,
					splits: splits.map((split, index) => ({ ...split, id: `c${index}`, settledAt: null })),
				},
				warning: null,
			},
		});
	});
	await page.route(`**${API}/recurring-expenses`, (route) =>
		route.fulfill({ json: { recurringExpenses: [] } }),
	);
	await page.route(`**${API}/dashboard`, (route) =>
		route.fulfill({ json: { openShoppingCount: 0, dueChores: [], dueRecurringExpenses: [] } }),
	);
	await mockUnreadCount(page, API);
	return { posts };
}

test('a shopping prefill opens on the amount; Enter saves and the toast names the impact', async ({
	page,
}) => {
	const { posts } = await mockWg(page, []);
	await page.route(`**${API}/shopping`, (route) =>
		route.fulfill({
			json: {
				items: [
					{
						id: 'bought-1',
						name: 'Hafermilch',
						quantity: null,
						addedByMemberId: memberId,
						boughtAt: NOW,
						boughtByMemberId: memberId,
						createdAt: NOW,
					},
				],
			},
		}),
	);
	await page.setViewportSize({ width: 390, height: 780 });
	await navigateToFeature(page, `/wg/${shareCode}/shopping`);
	await dismissOnboarding(page);
	await page.getByRole('link', { name: 'Ausgabe eintragen' }).first().click();

	const dialog = page.getByRole('dialog');
	await expect(dialog.getByLabel('Beschreibung', { exact: true })).toHaveValue(/Hafermilch/);
	const category = dialog.getByRole('button', { name: 'Kategorie: Lebensmittel' });
	await expect(category).toBeVisible();
	const amount = dialog.getByLabel('Betrag', { exact: true });
	await expect(amount).toBeFocused();

	// Amount sits above the category, the category above the payer.
	// The sheet may still be moving up, so the two are measured until it stands.
	await expect
		.poll(async () => {
			const amountBox = await amount.boundingBox();
			const chipBox = await category.boundingBox();
			return amountBox && chipBox && amountBox.y < chipBox.y;
		})
		.toBe(true);

	await amount.fill('9,60');
	await amount.press('Enter');
	await expect.poll(() => posts.length).toBe(1);
	expect(posts[0]).toMatchObject({ amountCents: 960, category: 'groceries' });
	// Equal split between two people: the other one owes half.
	await expect(
		page.getByText(
			/Gespeichert\. Du hast 4,80\s€ für Mina ausgelegt\. Bezahlt wird außerhalb der App\./,
		),
	).toBeVisible();
});

test('the category follows an earlier expense with the same description until one is picked', async ({
	page,
}) => {
	await mockWg(page, [pastExpense('Putzmittel', 'household')]);
	await page.setViewportSize({ width: 320, height: 640 });
	await navigateToFeature(page, `/wg/${shareCode}/expenses`);
	await dismissOnboarding(page);
	await page.getByRole('button', { name: 'Ausgabe hinzufügen' }).first().click();

	const dialog = page.getByRole('dialog');
	const description = dialog.getByLabel('Beschreibung', { exact: true });
	const amount = dialog.getByLabel('Betrag', { exact: true });
	await expect(amount).toBeFocused();
	await expect(dialog.getByRole('button', { name: 'Kategorie: Sonstiges' })).toBeVisible();
	// Enter moves on to the other required field while it is empty instead of submitting.
	await amount.press('Enter');
	await expect(description).toBeFocused();
	await description.fill('putzmittel ');
	const household = dialog.getByRole('button', { name: 'Kategorie: Haushalt' });
	await expect(household).toBeVisible();
	await description.press('Enter');
	await expect(amount).toBeFocused();

	// Arrow keys move the single choice; a picked category is not replaced by the default.
	await household.click();
	await expect(dialog.getByRole('radio', { name: 'Haushalt' })).toBeChecked();
	await dialog.getByRole('radio', { name: 'Haushalt' }).focus();
	await page.keyboard.press('ArrowRight');
	await expect(dialog.getByRole('radio', { name: 'Wohnen & Nebenkosten' })).toBeChecked();
	await description.fill('Putzmittel 2');
	await description.fill('Putzmittel');
	await expect(dialog.getByRole('radio', { name: 'Wohnen & Nebenkosten' })).toBeChecked();
});

test('an unknown category in the link is ignored', async ({ page }) => {
	await mockWg(page, []);
	await navigateToFeature(page, `/wg/${shareCode}/expenses?new=1&desc=Test&category=rent`);
	await dismissOnboarding(page);
	const dialog = page.getByRole('dialog');
	await expect(dialog.getByRole('button', { name: 'Kategorie: Sonstiges' })).toBeVisible();
	await expect(dialog.getByLabel('Betrag', { exact: true })).toBeFocused();
});

test('tapping the selected category counts as a choice', async ({ page }) => {
	await mockWg(page, [pastExpense('Putzmittel', 'household')]);
	await navigateToFeature(page, `/wg/${shareCode}/expenses`);
	await dismissOnboarding(page);
	await page.getByRole('button', { name: 'Ausgabe hinzufügen' }).first().click();
	const dialog = page.getByRole('dialog');
	const category = dialog.getByRole('button', { name: 'Kategorie: Sonstiges' });
	await category.click();
	await dialog.locator('label', { hasText: 'Sonstiges' }).click();
	// The choice is made: the pictures make room again and the focus is back where it came from.
	await expect(dialog.getByRole('radiogroup')).toHaveCount(0);
	await expect(category).toBeFocused();
	await dialog.getByLabel('Beschreibung', { exact: true }).fill('Putzmittel');
	await expect(category).toBeVisible();
});

test('a category hint in the link yields to an earlier expense with the same description', async ({
	page,
}) => {
	await mockWg(page, [pastExpense('Putzmittel', 'household')]);
	await navigateToFeature(
		page,
		`/wg/${shareCode}/expenses?new=1&desc=Putzmittel&categoryHint=groceries`,
	);
	await dismissOnboarding(page);
	await expect(
		page.getByRole('dialog').getByRole('button', { name: 'Kategorie: Haushalt' }),
	).toBeVisible();
});

test('a matching earlier expense is pointed out and saving stays one tap', async ({ page }) => {
	const { posts } = await mockWg(page, [pastExpense('Wocheneinkauf', 'groceries')]);
	await page.setViewportSize({ width: 320, height: 640 });
	await navigateToFeature(page, `/wg/${shareCode}/expenses`);
	await dismissOnboarding(page);
	await page.getByRole('button', { name: 'Ausgabe hinzufügen' }).first().click();

	const dialog = page.getByRole('dialog');
	const amount = dialog.getByLabel('Betrag', { exact: true });
	const hint = dialog.getByText(/Schon eingetragen\? Heute von .+ bezahlt: „Wocheneinkauf“/);
	await amount.fill('5,00');
	await dialog.getByLabel('Beschreibung', { exact: true }).fill('wocheneinkauf ');
	await expect(hint).toBeVisible();
	await amount.fill('6,00');
	await expect(hint).toHaveCount(0);
	await amount.fill('5,00');
	await expect(hint).toBeVisible();
	await dialog.getByRole('button', { name: 'Ausgabe speichern' }).click();
	await expect.poll(() => posts.length).toBe(1);
});

test('a long title is cut in the hint after day and payer', async ({ page }) => {
	const title = 'Wocheneinkauf beim Supermarkt und Putzsachen für die Küche';
	const payer = 'Maximiliane-Sophie';
	await mockWg(page, [{ ...pastExpense(title, 'groceries'), paidByMemberId: MINA.id }]);
	await page.route(`**${API}/members`, (route) =>
		route.fulfill({
			json: {
				members: [
					{ id: memberId, name: memberName, color: null, active: true },
					{ ...MINA, name: payer },
				],
				viewerIsAdmin: false,
			},
		}),
	);
	await page.setViewportSize({ width: 320, height: 640 });
	await navigateToFeature(page, `/wg/${shareCode}/expenses`);
	await dismissOnboarding(page);
	await page.getByRole('button', { name: 'Ausgabe hinzufügen' }).first().click();

	const dialog = page.getByRole('dialog');
	await dialog.getByLabel('Betrag', { exact: true }).fill('5,00');
	await dialog.getByLabel('Beschreibung', { exact: true }).fill(title);
	const hint = dialog.getByRole('status').filter({ hasText: 'Schon eingetragen?' });
	const lead = `Heute von ${payer} bezahlt:`;
	await expect(hint).toHaveText(`Schon eingetragen? ${lead} „${title}“`);
	// The two lines the hint is cut to hold everything up to the title.
	const below = await hint.evaluate((node, lead) => {
		const text = node.firstChild as Text;
		const range = document.createRange();
		range.setStart(text, 0);
		range.setEnd(text, text.data.indexOf(lead) + lead.length);
		return range.getBoundingClientRect().bottom - node.getBoundingClientRect().bottom;
	}, lead);
	expect(below).toBeLessThan(2);
});

test.describe('receipt reading', () => {
	// The worker must not answer for the blocked recognition assets.
	test.use({ serviceWorkers: 'block' });

	const PHOTO = {
		name: 'receipt.png',
		mimeType: 'image/png',
		buffer: Buffer.from(
			'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg==',
			'base64',
		),
	};

	async function openExpenses(page: Page, query = ''): Promise<void> {
		await navigateToFeature(page, `/wg/${shareCode}/expenses${query}`);
		await dismissOnboarding(page);
	}

	async function mockReceiptWg(page: Page): Promise<void> {
		await mockWg(page, []);
		await page.route('**/api/upload/sign', (route) => route.fulfill({ status: 503, json: {} }));
	}

	test('replacing the kept draft drops the picture picked for it', async ({ page }) => {
		await mockReceiptWg(page);
		await openExpenses(page);
		await page.getByRole('button', { name: 'Ausgabe hinzufügen' }).first().click();
		const dialog = page.getByRole('dialog');
		await dialog.getByLabel('Beschreibung', { exact: true }).fill('Wocheneinkauf');
		await dialog.getByRole('button', { name: 'Schließen', exact: true }).click();
		await page.getByRole('alertdialog').getByRole('button', { name: 'Behalten' }).click();
		await expect(dialog).toBeHidden();

		await openExpenses(page, '?new=1&desc=Milch');
		await dialog.locator('input[type="file"]').setInputFiles(PHOTO);
		const read = dialog.getByRole('button', { name: 'Betrag vom Beleg lesen' });
		await expect(read).toBeVisible();
		await dialog.getByRole('button', { name: /und „Milch“ übernehmen/ }).click();
		await page.getByRole('alertdialog').getByRole('button', { name: 'Entwurf verwerfen' }).click();
		await expect(dialog.getByLabel('Beschreibung', { exact: true })).toHaveValue('Milch');
		await expect(read).toHaveCount(0);
	});

	test('a reading that fails keeps the focus on the button for another try', async ({ page }) => {
		test.setTimeout(90_000);
		await mockReceiptWg(page);
		await page.context().route('**/tesseract/**', (route) => route.abort());
		await openExpenses(page);
		await page.getByRole('button', { name: 'Ausgabe hinzufügen' }).first().click();
		const dialog = page.getByRole('dialog');
		await dialog.locator('input[type="file"]').setInputFiles(PHOTO);
		const read = dialog.getByRole('button', { name: 'Betrag vom Beleg lesen' });
		await read.click();
		await expect(dialog.getByRole('alert').filter({ hasText: /Texterkennung|Bild/ })).toBeVisible({
			timeout: 60_000,
		});
		await expect(read).toBeFocused();
	});
});
