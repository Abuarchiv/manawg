// English shopping list and supplies: rows, drawers, prompts, suggestions, forms and load errors.
// Why: Every shopping and supplies string ships in two languages; a missed one would show German chrome in English.

import { type BrowserContext, expect, type Page, test } from '@playwright/test';
import { groupItemsByCategory, type InventoryItemDto } from '../src/features/inventory/inventory';
import {
	dismissOnboarding,
	FIXTURE_WG,
	mockUnreadCount,
	navigateToFeature,
	setupMember,
	skipUnlessFixtures,
} from './support/helpers';
import { expectNoGermanChrome, expectNoHorizontalOverflow, setEnglishLocale } from './support/i18n';

const BASE = `/api/wg/${FIXTURE_WG.shareCode}`;
const SHOPPING = `/wg/${FIXTURE_WG.shareCode}/shopping`;
const VORRAETE = `/wg/${FIXTURE_WG.shareCode}/supplies`;
const MINA_ID = '0ab8c8f2-5d03-4a84-aadc-4c5d7e8abf55';
const WIDTHS = [320, 390] as const;
const SCHEMES = ['light', 'dark'] as const;
const HOUR_MS = 60 * 60 * 1000;

function shoppingItem(overrides: Record<string, unknown>) {
	const createdAt = new Date(Date.now() - 2 * HOUR_MS).toISOString();
	return {
		id: 'item',
		name: 'Item',
		quantity: null,
		addedByMemberId: FIXTURE_WG.memberId,
		boughtAt: null,
		boughtByMemberId: null,
		createdAt,
		updatedAt: createdAt,
		...overrides,
	};
}

function stock(overrides: Partial<InventoryItemDto>): InventoryItemDto {
	const at = '2026-10-20T10:00:00.000Z';
	return {
		id: 'stock',
		wgId: FIXTURE_WG.id,
		name: 'Stock',
		quantity: 3,
		unit: 'piece',
		threshold: 1,
		category: 'other',
		lastDecrementedAt: null,
		decrementCount30d: 0,
		createdAt: at,
		updatedAt: at,
		...overrides,
	};
}

const SUPPLIES = [
	stock({
		id: 'soap',
		name: 'Soap',
		quantity: 0,
		unit: 'pack',
		threshold: 2,
		category: 'bathroom',
		decrementCount30d: 1,
	}),
	stock({
		id: 'rice',
		name: 'Rice',
		quantity: 2,
		unit: 'roll',
		threshold: 1,
		category: 'kitchen',
		decrementCount30d: 3,
	}),
	stock({ id: 'detergent', name: 'Detergent', quantity: 1.5, unit: 'litre', category: 'cleaning' }),
];

async function mockInventory(page: Page, items: InventoryItemDto[]): Promise<void> {
	await page.route(`**${BASE}/inventory`, (route) =>
		route.request().method() === 'GET'
			? route.fulfill({ json: { items, grouped: groupItemsByCategory(items) } })
			: route.fallback(),
	);
}

async function mockShopping(page: Page, items: unknown[]): Promise<void> {
	await page.route(`**${BASE}/shopping`, (route) =>
		route.request().method() === 'GET' ? route.fulfill({ json: { items } }) : route.fallback(),
	);
}

async function prepare(
	page: Page,
	context: BrowserContext,
	baseURL: string | undefined,
	width: number,
	colorScheme: 'light' | 'dark',
): Promise<void> {
	await setEnglishLocale(context, baseURL ?? 'http://localhost:3101');
	await setupMember(page);
	await mockUnreadCount(page, BASE);
	await page.setViewportSize({ width, height: 780 });
	await page.emulateMedia({ colorScheme });
}

async function expectNoSidewaysScroll(page: Page, width: number): Promise<void> {
	if (width === 320) return expectNoHorizontalOverflow(page);
	const widths = await page.evaluate(() => ({
		scroll: document.documentElement.scrollWidth,
		client: document.documentElement.clientWidth,
	}));
	expect(widths.scroll).toBeLessThanOrEqual(widths.client);
}

test.describe('English shopping list', () => {
	skipUnlessFixtures();

	for (const width of WIDTHS) {
		for (const scheme of SCHEMES) {
			const where = `${width}px ${scheme}`;

			test(`list, rows, drawer and prompts ${where}`, async ({ page, context, baseURL }) => {
				await prepare(page, context, baseURL, width, scheme);
				const justNow = new Date(Date.now() - 5 * 60 * 1000).toISOString();
				await mockShopping(page, [
					shoppingItem({ id: 'milk', name: 'Milk', quantity: '2' }),
					shoppingItem({ id: 'rice', name: 'Rice', addedByMemberId: MINA_ID }),
					shoppingItem({
						id: 'coffee',
						name: 'Coffee',
						addedByMemberId: MINA_ID,
						boughtAt: justNow,
						boughtByMemberId: MINA_ID,
					}),
					shoppingItem({
						id: 'bread',
						name: 'Bread',
						boughtAt: justNow,
						boughtByMemberId: FIXTURE_WG.memberId,
					}),
				]);
				await mockInventory(page, [
					SUPPLIES[0] as InventoryItemDto,
					stock({
						id: 'bread-stock',
						name: 'Bread',
						quantity: 0,
						unit: 'piece',
						threshold: 2,
						category: 'kitchen',
					}),
				]);
				await navigateToFeature(page, SHOPPING);
				await dismissOnboarding(page);

				await expect(page.locator('html')).toHaveAttribute('lang', 'en-GB');
				await expect(page).toHaveTitle(/Shopping/);
				await expect(page.getByRole('heading', { name: 'Shopping', level: 1 })).toBeAttached();
				await expect(page.getByText('items to buy', { exact: true })).toBeVisible();
				const list = page.getByRole('region', { name: 'Shopping items' });
				await expect(list.getByText('2', { exact: true })).toBeVisible();
				await expect(list.getByText('Added by you')).toBeAttached();
				await expect(list.getByText('Added by Mina')).toBeAttached();
				await expect(page.getByText('Running low', { exact: true }).first()).toBeVisible();
				await expect(page.getByRole('button', { name: 'Add Soap' })).toBeVisible();
				await expect(page.getByPlaceholder('Add item')).toBeVisible();
				await expect(page.getByRole('button', { name: 'Add item', exact: true })).toBeVisible();
				await expect(page.getByRole('checkbox', { name: 'Mark Milk as bought' })).toBeVisible();
				await expect(page.getByRole('link', { name: 'Record expense' })).toBeVisible();
				await expect(page.getByRole('button', { name: 'Not now' }).first()).toBeVisible();
				await expect(page.getByText('Bought Bread. Increase stock by 3 pcs?')).toBeVisible();
				await expect(page.getByRole('button', { name: 'Bread: increase stock' })).toBeVisible();
				await expectNoGermanChrome(page);
				await expectNoSidewaysScroll(page, width);

				await expect(list.getByRole('heading', { name: '2 bought' })).toBeVisible();
				await expect(list.locator('#shopping-coffee')).toContainText('by Mina');
				await expect(list.locator('#shopping-bread')).toContainText('by you');

				await page.getByRole('button', { name: 'Item actions: Milk' }).click();
				const drawer = page.getByRole('dialog');
				await expect(drawer.getByLabel('Name', { exact: true })).toHaveValue('Milk');
				const quantity = drawer.getByLabel('Quantity (optional)');
				await expect(quantity).toHaveValue('2');
				await expect(drawer.getByText('Added by', { exact: true })).toBeVisible();
				await expect(drawer.getByText('You', { exact: true })).toBeVisible();
				await expect(drawer.getByRole('button', { name: 'Mark as bought' })).toBeVisible();
				await expect(drawer.getByRole('button', { name: 'More actions: Milk' })).toBeVisible();
				await expect(drawer.getByRole('button', { name: 'Close' })).toBeVisible();
				await expectNoGermanChrome(page);
				await quantity.fill('3');
				await expect(drawer.getByRole('button', { name: 'Save' })).toBeVisible();
				await quantity.fill('2');
				await expect(drawer.getByRole('button', { name: 'Save' })).toHaveCount(0);
				await drawer.getByRole('button', { name: 'More actions: Milk' }).click();
				await page.getByRole('menuitem', { name: 'Remove item' }).click();
				const question = page.getByRole('dialog', { name: 'Remove “Milk” for good?' });
				await expect(question.getByText('This cannot be undone.')).toBeVisible();
				await expect(question.getByRole('button', { name: 'Remove for good' })).toBeVisible();
				await expectNoGermanChrome(page);
				await expectNoSidewaysScroll(page, width);
			});
		}
	}

	test('done item drawer offers the expense and the clear dialog is English', async ({
		page,
		context,
		baseURL,
	}) => {
		await prepare(page, context, baseURL, 390, 'light');
		const bought = new Date(Date.now() - 30 * HOUR_MS).toISOString();
		await mockShopping(page, [
			shoppingItem({
				id: 'coffee',
				name: 'Coffee',
				boughtAt: bought,
				boughtByMemberId: MINA_ID,
			}),
			shoppingItem({ id: 'tea', name: 'Tea', boughtAt: bought, boughtByMemberId: null }),
		]);
		await mockInventory(page, []);
		await page.route(`**${BASE}/members`, (route) =>
			route.request().method() === 'GET'
				? route.fulfill({
						json: {
							members: [
								{ id: FIXTURE_WG.memberId, name: FIXTURE_WG.memberName, active: true },
								{ id: MINA_ID, name: 'Mina', active: true },
							],
							viewerIsAdmin: true,
						},
					})
				: route.fallback(),
		);
		await navigateToFeature(page, SHOPPING);
		await dismissOnboarding(page);

		await expect(page.getByText('Everything bought', { exact: true })).toBeVisible();
		await expect(page.getByRole('heading', { name: '2 bought' })).toBeVisible();
		await page.getByRole('button', { name: 'Item actions: Coffee' }).click();
		const drawer = page.getByRole('dialog');
		await expect(drawer.getByText('Added by', { exact: true })).toBeVisible();
		await expect(drawer.getByText('You', { exact: true })).toBeVisible();
		await expect(drawer.getByText('Bought by', { exact: true })).toBeVisible();
		await expect(drawer.getByText('Mina', { exact: true })).toBeVisible();
		await expect(drawer.getByRole('button', { name: 'Put back on the list' })).toBeVisible();
		await expect(drawer.getByRole('link', { name: 'Add as expense' })).toBeVisible();
		await expect(drawer.getByText('or an admin can remove it.')).toHaveCount(0);
		await expectNoGermanChrome(page);
		await drawer.getByRole('button', { name: 'Close' }).click();

		const clear = page.getByRole('button', { name: 'Remove all (2 bought)' });
		await expect(clear).toBeVisible();
		await clear.click();
		const dialog = page.getByRole('alertdialog');
		await expect(dialog.getByText('Remove bought items?')).toBeVisible();
		await expect(
			dialog.getByText(
				'2 bought items are permanently removed for the whole flat. Open items stay.',
			),
		).toBeVisible();
		await expect(dialog.getByRole('button', { name: 'Cancel' })).toBeVisible();
		await expect(dialog.getByRole('button', { name: 'Remove', exact: true })).toBeVisible();
		await expectNoGermanChrome(page);
	});

	test('an empty list, staples, a failed add and a failed load are English', async ({
		page,
		context,
		baseURL,
	}) => {
		await prepare(page, context, baseURL, 390, 'light');
		await mockShopping(page, []);
		await mockInventory(page, []);
		await page.route(`**${BASE}/shopping`, (route) => {
			const method = route.request().method();
			if (method === 'GET') return route.fulfill({ json: { items: [] } });
			return route.fulfill({ status: 500, json: { error: 'server_error' } });
		});
		await navigateToFeature(page, SHOPPING);
		await dismissOnboarding(page);

		await expect(page.getByText('The list is empty')).toBeVisible();
		await expect(page.getByText('What else is missing?')).toBeVisible();
		await expect(page.getByText('Suggestions', { exact: true })).toBeVisible();
		await expect(page.getByRole('button', { name: 'Add Toilet paper' })).toBeVisible();
		await expectNoGermanChrome(page);

		const name = page.getByLabel('Item name');
		await name.focus();
		await expect(name).toHaveAttribute('placeholder', 'e.g. 2 avocados');
		await name.fill('2 oat milk');
		await page.getByRole('button', { name: 'Add item', exact: true }).click();
		await expect(
			page.getByText(
				'The item could not be added. Check whether it is already on the list, then try again.',
			),
		).toBeVisible();
		await expectNoGermanChrome(page);

		await page.unroute(`**${BASE}/shopping`);
		await page.route(`**${BASE}/shopping`, (route) =>
			route.fulfill({ status: 500, json: { error: 'server_error' } }),
		);
		await page.reload();
		await dismissOnboarding(page);
		await expect(
			page.getByText('Shopping list could not be loaded. Try again in a moment.'),
		).toBeVisible();
		await expect(page.getByRole('button', { name: 'Reload list' })).toBeVisible();
		await expectNoGermanChrome(page);
		await expectNoSidewaysScroll(page, 390);
	});

	test('the route error boundary is English', async ({ page, context, baseURL }) => {
		await prepare(page, context, baseURL, 390, 'light');
		await mockInventory(page, []);
		// A reply the page cannot parse makes the list throw while rendering.
		await page.route(`**${BASE}/shopping`, (route) => route.fulfill({ json: { items: 'broken' } }));
		await navigateToFeature(page, SHOPPING);
		await expect(
			page.getByRole('heading', { name: 'Shopping could not be loaded right now' }),
		).toBeVisible();
		await expect(page.getByText('Something went wrong in the shopping list.')).toBeVisible();
		await expectNoGermanChrome(page);
	});
});

test.describe('English supplies', () => {
	skipUnlessFixtures();

	for (const width of WIDTHS) {
		for (const scheme of SCHEMES) {
			const where = `${width}px ${scheme}`;

			test(`groups, rows, form and quick restock ${where}`, async ({ page, context, baseURL }) => {
				await prepare(page, context, baseURL, width, scheme);
				await mockInventory(page, SUPPLIES);
				await mockShopping(page, []);
				await navigateToFeature(page, VORRAETE);
				await dismissOnboarding(page);

				await expect(page.locator('html')).toHaveAttribute('lang', 'en-GB');
				await expect(page).toHaveTitle(/Supplies/);
				await expect(page.getByRole('heading', { name: 'Supplies', level: 1 })).toBeAttached();
				await expect(page.getByText('3 items in stock')).toBeAttached();
				await expect(page.getByText('1 item', { exact: true })).toBeVisible();
				await expect(page.getByText('is running low')).toBeVisible();
				await expect(page.getByRole('heading', { name: 'Running low' })).toBeVisible();
				await expect(page.getByRole('heading', { name: 'Kitchen' })).toBeVisible();
				await expect(page.getByRole('heading', { name: 'Cleaning supplies' })).toBeVisible();
				const onShelf = (name: string) =>
					page.locator('[data-inventory-item]').filter({ hasText: name });
				const entry = (name: string) => page.locator('li').filter({ has: onShelf(name) });
				await expect(onShelf('Soap')).toContainText('Empty');
				await expect(onShelf('Soap')).toContainText('Restock at 2');
				await expect(entry('Soap')).toContainText('0 packs');
				await expect(onShelf('Rice')).toContainText('Restock at 1 roll');
				await expect(entry('Rice')).toContainText('2 rolls');
				await expect(entry('Detergent')).toContainText('1.5 L');
				await expect(page.getByRole('button', { name: 'Add to list: Soap' })).toBeVisible();
				await expect(page.getByRole('button', { name: 'Quick restock' })).toBeVisible();
				await expectNoGermanChrome(page);
				await expectNoSidewaysScroll(page, width);

				await onShelf('Soap').click();
				const soap = page.getByRole('dialog', { name: 'Soap' });
				await expect(
					soap.getByRole('button', { name: 'Decrease Soap by one (stock 0)' }),
				).toBeVisible();
				await soap.getByRole('button', { name: 'Close' }).click();
				await expect(soap).toHaveCount(0);

				await onShelf('Rice').click();
				const rice = page.getByRole('dialog', { name: 'Rice' });
				await expect(rice.getByRole('button', { name: 'Decrease Rice by one' })).toBeVisible();
				await expect(rice.getByRole('button', { name: 'Increase Rice by one' })).toBeVisible();
				await expect(rice.getByText('Restock at')).toBeVisible();
				await expect(rice.getByText('3 times in 30 days')).toBeVisible();
				await expect(rice.getByRole('button', { name: 'Edit Rice' })).toBeVisible();
				await expect(rice.getByRole('button', { name: 'Add to list' })).toBeVisible();
				await expectNoGermanChrome(page);
				await rice.getByRole('button', { name: 'More actions: Rice' }).click();
				await page.getByRole('menuitem', { name: 'Remove item' }).click();
				const question = page.getByRole('dialog', { name: 'Remove “Rice” for good?' });
				await expect(question.getByRole('button', { name: 'Remove for good' })).toBeVisible();
				await question.getByRole('button', { name: 'Cancel' }).click();
				await expect(question).toHaveCount(0);
				await rice.getByRole('button', { name: 'Close' }).click();
				await expect(rice).toHaveCount(0);

				await page.getByRole('button', { name: 'Quick restock' }).click();
				const sheet = page.getByRole('dialog');
				await expect(sheet.getByText('Each tap adds to the stock right away.')).toBeVisible();
				await expect(sheet.getByText('2 rolls in stock')).toBeVisible();
				await expect(sheet.getByRole('button', { name: 'Increase Soap by 3 packs' })).toBeVisible();
				// The cross at the top and the button at the foot.
				await expect(sheet.getByRole('button', { name: 'Close' })).toHaveCount(2);
				await expectNoGermanChrome(page);
				await sheet.getByRole('button', { name: 'Close' }).last().click();
				await expect(sheet).toHaveCount(0);

				await onShelf('Detergent').click();
				await page.getByRole('button', { name: 'Edit Detergent' }).click();
				const form = page.getByRole('dialog', { name: 'Edit item' });
				await expect(form).toBeVisible();
				await expect(form.getByLabel('Name', { exact: true })).toHaveValue('Detergent');
				await expect(form.getByLabel('Quantity', { exact: true })).toHaveValue('1.5');
				await expect(form.getByLabel('Restock at', { exact: true })).toHaveValue('1');
				await expect(form.getByLabel('Unit')).toHaveValue('litre');
				await expect(form.getByLabel('Category')).toHaveValue('cleaning');
				await expect(
					form.getByText('When stock drops to 1 L, the item goes onto the shopping list.'),
				).toBeVisible();
				await expectNoGermanChrome(page);
				await form.getByLabel('Name', { exact: true }).fill('Detergent XL');
				await form.getByRole('button', { name: 'Close' }).click();
				const discard = page.getByRole('alertdialog');
				await expect(discard.getByText('Discard changes?')).toBeVisible();
				await expect(discard.getByText('Your changes have not been saved yet.')).toBeVisible();
				await expect(discard.getByRole('button', { name: 'Keep editing' })).toBeVisible();
				await discard.getByRole('button', { name: 'Discard' }).click();
				await expectNoSidewaysScroll(page, width);
			});
		}
	}

	test('the new item form lists English units and takes decimals with a point', async ({
		page,
		context,
		baseURL,
	}) => {
		await prepare(page, context, baseURL, 390, 'light');
		await mockInventory(page, SUPPLIES);
		await navigateToFeature(page, VORRAETE);
		await dismissOnboarding(page);

		await page.getByRole('button', { name: 'Add item' }).click();
		const form = page.getByRole('dialog');
		await expect(form.getByText('New item')).toBeVisible();
		await expect(form.getByPlaceholder('e.g. Pasta')).toBeVisible();
		await expect(form.getByLabel('Unit').getByRole('option', { name: 'pc' })).toBeAttached();
		await expect(form.getByLabel('Unit').getByRole('option', { name: 'roll' })).toBeAttached();
		await expect(form.getByLabel('Unit').getByRole('option', { name: 'pack' })).toBeAttached();
		await expect(
			form.getByLabel('Category').getByRole('option', { name: 'Bathroom' }),
		).toBeAttached();
		await expect(
			form.getByLabel('Category').getByRole('option', { name: 'Cleaning supplies' }),
		).toBeAttached();

		await form.getByLabel('Quantity', { exact: true }).fill('2,555');
		await expect(form.getByLabel('Quantity', { exact: true })).toHaveValue('2.55');
		await form.getByLabel('Name', { exact: true }).fill('rice');
		await form.getByRole('button', { name: 'Save' }).click();
		await expect(form.getByText('Already exists: Rice (2 rolls)')).toBeVisible();
		await expectNoGermanChrome(page);
	});

	test('the route error boundary is English', async ({ page, context, baseURL }) => {
		await prepare(page, context, baseURL, 390, 'light');
		await page.route(`**${BASE}/inventory`, (route) =>
			route.fulfill({ json: { items: 'broken' } }),
		);
		await navigateToFeature(page, VORRAETE);
		await expect(
			page.getByRole('heading', { name: 'Supplies could not be loaded right now' }),
		).toBeVisible();
		await expect(page.getByText('Something went wrong in supplies.')).toBeVisible();
		await expectNoGermanChrome(page);
	});

	test('an empty list and a failed load are English', async ({ page, context, baseURL }) => {
		await prepare(page, context, baseURL, 390, 'light');
		await mockInventory(page, []);
		await navigateToFeature(page, VORRAETE);
		await dismissOnboarding(page);
		await expect(page.getByText('No supplies added')).toBeVisible();
		await expect(
			page.getByRole('heading', { name: 'What should always be at home?' }),
		).toBeVisible();
		await expect(
			page.getByText(
				'Tap what you have at home. When something runs out, it goes onto the shopping list by itself.',
			),
		).toBeVisible();
		await expect(page.getByRole('button', { name: 'Add Toilet paper' })).toBeVisible();
		await expectNoGermanChrome(page);

		await page.unroute(`**${BASE}/inventory`);
		await page.route(`**${BASE}/inventory`, (route) =>
			route.fulfill({ status: 500, json: { error: 'server_error' } }),
		);
		await page.reload();
		await dismissOnboarding(page);
		await expect(
			page.getByText('Supplies could not be loaded. Try again in a moment.'),
		).toBeVisible();
		await expect(page.getByText('Currently unavailable')).toBeAttached();
		await expect(page.getByText('Not loaded', { exact: true })).toBeVisible();
		await expect(page.getByRole('button', { name: 'Reload supplies' })).toBeVisible();
		await expectNoGermanChrome(page);
		await expectNoSidewaysScroll(page, 390);
	});
});
