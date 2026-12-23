// Inventory restock retry.
// Why: Stock changes must be exact and replay-safe.

import { expect, type Locator, type Page, test } from '@playwright/test';
import { groupItemsByCategory, type InventoryItemDto } from '../src/features/inventory/inventory';
import { dismissOnboarding, FIXTURE_WG, navigateToFeature, setupMember } from './support/helpers';

/** A supply on the shelf or in its row; a tap opens the sheet with "Bearbeiten". */
const onShelf = (page: Page, name: string): Locator =>
	page.locator('[data-inventory-item]').filter({ hasText: name });

/** The supply with its stepper and its mark for the shopping list. */
const entry = (page: Page, name: string): Locator =>
	page.locator('li').filter({ has: onShelf(page, name) });

/** Removing sits in the round menu of the open sheet and asks before it happens. */
async function askToRemove(page: Page, name: string): Promise<Locator> {
	await page.getByRole('button', { name: `Weitere Aktionen: ${name}` }).click();
	await page.getByRole('menuitem', { name: 'Vorrat entfernen' }).click();
	return page.getByRole('dialog', { name: `„${name}“ endgültig entfernen?` });
}

async function openSupply(page: Page, name: string): Promise<Locator> {
	await onShelf(page, name).click();
	const sheet = page.getByRole('dialog', { name, exact: true });
	await expect(sheet).toBeVisible();
	return sheet;
}

async function closeSheet(sheet: Locator): Promise<void> {
	await sheet.getByRole('button', { name: 'Schließen' }).click();
	await expect(sheet).toHaveCount(0);
}

test.describe('inventory restock retry', () => {
	test('quick restock retry keeps its idempotency key per inventory item', async ({ page }) => {
		const firstId = '11111111-1111-4111-8111-111111111111';
		const secondId = '22222222-2222-4222-8222-222222222222';
		const initialItems = [
			{
				id: firstId,
				wgId: FIXTURE_WG.id,
				name: 'Reis',
				quantity: 5,
				unit: 'pack',
				threshold: 1,
				category: 'kitchen',
				lastDecrementedAt: '2026-09-23T10:00:00.000Z',
				decrementCount30d: 3,
				createdAt: '2026-09-20T10:00:00.000Z',
				updatedAt: '2026-09-23T10:00:00.000Z',
			},
			{
				id: secondId,
				wgId: FIXTURE_WG.id,
				name: 'Linsen',
				quantity: 2,
				unit: 'pack',
				threshold: 1,
				category: 'kitchen',
				lastDecrementedAt: '2026-09-23T10:00:00.000Z',
				decrementCount30d: 2,
				createdAt: '2026-09-20T10:00:00.000Z',
				updatedAt: '2026-09-23T10:00:00.000Z',
			},
		];
		const quantities = new Map(initialItems.map((item) => [item.id, item.quantity]));
		const keysByItem = new Map<string, string[]>();
		const committedKeyByItem = new Map<string, string>();

		await setupMember(page);
		await page.route(`**/api/wg/${FIXTURE_WG.shareCode}/inventory`, async (route) => {
			if (route.request().method() !== 'GET') {
				await route.continue();
				return;
			}
			const items = initialItems.map((item) => ({ ...item, quantity: quantities.get(item.id) }));
			await route.fulfill({
				status: 200,
				contentType: 'application/json',
				body: JSON.stringify({
					items,
					grouped: { bathroom: [], kitchen: items, cleaning: [], other: [] },
				}),
			});
		});
		await page.route(`**/api/wg/${FIXTURE_WG.shareCode}/inventory/*`, async (route) => {
			const request = route.request();
			if (request.method() !== 'PATCH') {
				await route.continue();
				return;
			}
			const itemId = new URL(request.url()).pathname.split('/').at(-1) ?? '';
			const key = request.headers()['idempotency-key'] ?? '';
			const keys = keysByItem.get(itemId) ?? [];
			keys.push(key);
			keysByItem.set(itemId, keys);

			const item = initialItems.find((candidate) => candidate.id === itemId);
			if (!item) throw new Error(`unexpected inventory item ${itemId}`);

			if (itemId === firstId && keys.length === 1) {
				// Simulate a committed increment whose response was lost after commit.
				quantities.set(itemId, (quantities.get(itemId) ?? 0) + 1);
				committedKeyByItem.set(itemId, key);
				await route.fulfill({
					status: 503,
					contentType: 'application/json',
					body: '{"error":"server_error"}',
				});
				return;
			}

			if (committedKeyByItem.get(itemId) !== key) {
				quantities.set(itemId, (quantities.get(itemId) ?? 0) + 1);
				committedKeyByItem.set(itemId, key);
			}
			await route.fulfill({
				status: 200,
				contentType: 'application/json',
				body: JSON.stringify({ item: { ...item, quantity: quantities.get(itemId) } }),
			});
		});

		await navigateToFeature(page, `/wg/${FIXTURE_WG.shareCode}/supplies`);
		await dismissOnboarding(page);
		await page.getByRole('button', { name: 'Schnell nachfüllen' }).click();
		const drawer = page
			.locator('[data-slot="drawer-popup"]')
			.filter({ hasText: 'Schnell nachfüllen' });

		await drawer.getByRole('button', { name: 'Reis um 1 Packung erhöhen' }).click();
		await expect(
			drawer.getByText('„Reis“ konnte nicht nachgefüllt werden: Versuche es gleich erneut.'),
		).toBeVisible();
		await drawer.getByRole('button', { name: 'Linsen um 1 Packung erhöhen' }).click();
		await expect.poll(() => keysByItem.get(secondId)?.length).toBe(1);
		await drawer.getByRole('button', { name: 'Reis um 1 Packung erhöhen' }).click();
		await expect.poll(() => keysByItem.get(firstId)?.length).toBe(2);

		expect(keysByItem.get(firstId)?.[1]).toBe(keysByItem.get(firstId)?.[0]);
		expect(quantities.get(firstId)).toBe(6);
	});

	test('inventory create, update, and delete survive a stale in-flight refresh', async ({
		page,
	}) => {
		const itemId = '11111111-1111-4111-8111-111111111111';
		const createdItemId = '22222222-2222-4222-8222-222222222222';
		const deletedItemId = '33333333-3333-4333-8333-333333333333';
		const initialItem: InventoryItemDto = {
			id: itemId,
			wgId: FIXTURE_WG.id,
			name: 'Reis',
			quantity: 5,
			unit: 'pack',
			threshold: 1,
			category: 'kitchen',
			lastDecrementedAt: '2026-09-23T10:00:00.000Z',
			decrementCount30d: 4,
			createdAt: '2026-09-20T10:00:00.000Z',
			updatedAt: '2026-09-23T10:00:00.000Z',
		};
		const deletedItem: InventoryItemDto = { ...initialItem, id: deletedItemId, name: 'Milch' };
		let items = [initialItem, deletedItem];
		let delayNextGet = false;
		let releaseStaleGet = () => {};
		let markStaleGetStarted = () => {};
		const staleGetStarted = new Promise<void>((resolve) => {
			markStaleGetStarted = resolve;
		});
		const staleGetGate = new Promise<void>((resolve) => {
			releaseStaleGet = resolve;
		});
		const inventoryUrl = `**/api/wg/${FIXTURE_WG.shareCode}/inventory`;

		await setupMember(page);
		await page.route(inventoryUrl, async (route) => {
			const request = route.request();
			if (request.method() === 'GET') {
				const snapshot = items.map((item) => ({ ...item }));
				if (delayNextGet) {
					delayNextGet = false;
					markStaleGetStarted();
					await staleGetGate;
				}
				await route.fulfill({
					json: { items: snapshot, grouped: groupItemsByCategory(snapshot) },
				});
				return;
			}

			if (request.method() === 'POST') {
				const body = request.postDataJSON() as Omit<
					InventoryItemDto,
					'id' | 'wgId' | 'lastDecrementedAt' | 'decrementCount30d' | 'createdAt' | 'updatedAt'
				>;
				const item: InventoryItemDto = {
					...body,
					id: createdItemId,
					wgId: FIXTURE_WG.id,
					lastDecrementedAt: null,
					decrementCount30d: 0,
					createdAt: '2026-09-27T10:00:00.000Z',
					updatedAt: '2026-09-27T10:00:00.000Z',
				};
				items = [...items, item];
				const responseItem = { ...item, decrementCount30d: undefined };
				await route.fulfill({ json: { item: responseItem } });
				return;
			}

			await route.continue();
		});
		await page.route(`**/api/wg/${FIXTURE_WG.shareCode}/inventory/*`, async (route) => {
			const request = route.request();
			const requestItemId = new URL(request.url()).pathname.split('/').at(-1);
			if (request.method() === 'PATCH') {
				const current = items.find((item) => item.id === requestItemId);
				if (!current) throw new Error(`unexpected inventory item ${requestItemId}`);
				const body = request.postDataJSON() as { quantityDelta: number };
				const item = {
					...current,
					quantity: current.quantity + body.quantityDelta,
					updatedAt: '2026-09-27T10:01:00.000Z',
				};
				items = items.map((candidate) => (candidate.id === item.id ? item : candidate));
				const responseItem = { ...item, decrementCount30d: undefined };
				await route.fulfill({ json: { item: responseItem } });
				return;
			}

			if (request.method() === 'DELETE') {
				items = items.filter((item) => item.id !== requestItemId);
				await route.fulfill({ json: { ok: true } });
				return;
			}

			await route.continue();
		});

		await navigateToFeature(page, `/wg/${FIXTURE_WG.shareCode}/supplies`);
		await dismissOnboarding(page);
		await expect(onShelf(page, 'Reis')).toBeVisible();
		delayNextGet = true;
		await page.evaluate(() => {
			// Focus refreshes are throttled to 10 s after a successful fetch; jump past it.
			const now = Date.now;
			Date.now = () => now() + 60_000;
			window.dispatchEvent(new Event('focus'));
		});
		await staleGetStarted;

		try {
			const rice = await openSupply(page, 'Reis');
			await rice.getByRole('button', { name: 'Reis um eins erhöhen' }).click();
			await closeSheet(rice);
			await expect(entry(page, 'Reis')).toContainText('6 Packungen');

			await page.getByRole('button', { name: 'Vorrat hinzufügen' }).click();
			await page.locator('#inventory-name').fill('Seife');
			await page.locator('#inventory-qty').fill('2');
			await page.getByRole('button', { name: 'Vorrat speichern' }).click();
			await expect(onShelf(page, 'Seife')).toBeVisible();

			const milk = await openSupply(page, 'Milch');
			const question = await askToRemove(page, 'Milch');
			await question.getByRole('button', { name: 'Endgültig entfernen' }).click();
			await expect(milk).toHaveCount(0);
			await expect(onShelf(page, 'Milch')).toHaveCount(0);

			const staleResponse = page.waitForResponse(
				(response) =>
					response.url().endsWith(`/api/wg/${FIXTURE_WG.shareCode}/inventory`) &&
					response.request().method() === 'GET',
			);
			releaseStaleGet();
			const response = await staleResponse;
			await response.finished();
			await page.evaluate(
				() =>
					new Promise<void>((resolve) =>
						requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
					),
			);

			await expect(onShelf(page, 'Seife')).toBeVisible();
			await expect(entry(page, 'Reis')).toContainText('6 Packungen');
			await expect(onShelf(page, 'Milch')).toHaveCount(0);

			// The PATCH reply carries no usage count; the known one stays.
			await openSupply(page, 'Reis');
			await expect(rice.getByText('4 Mal in 30 Tagen')).toBeVisible();
		} finally {
			releaseStaleGet();
		}
	});

	test('a deleted inventory item disappears before the refetch lands', async ({ page }) => {
		const item = {
			id: '11111111-1111-4111-8111-111111111111',
			wgId: FIXTURE_WG.id,
			name: 'Reis',
			quantity: 5,
			unit: 'pack',
			threshold: 1,
			category: 'kitchen',
			lastDecrementedAt: null,
			decrementCount30d: 0,
			createdAt: '2026-09-20T10:00:00.000Z',
			updatedAt: '2026-09-23T10:00:00.000Z',
		};
		let gets = 0;

		await setupMember(page);
		await page.route(`**/api/wg/${FIXTURE_WG.shareCode}/inventory`, async (route) => {
			if (route.request().method() !== 'GET') return route.continue();
			// Only the first load answers; the refetch after the delete stays in flight.
			if (++gets > 1) return;
			await route.fulfill({
				json: {
					items: [item],
					grouped: { bathroom: [], kitchen: [item], cleaning: [], other: [] },
				},
			});
		});
		await page.route(`**/api/wg/${FIXTURE_WG.shareCode}/inventory/${item.id}`, async (route) => {
			if (route.request().method() !== 'DELETE') return route.continue();
			await route.fulfill({ json: { ok: true } });
		});

		await navigateToFeature(page, `/wg/${FIXTURE_WG.shareCode}/supplies`);
		await dismissOnboarding(page);
		const sheet = await openSupply(page, 'Reis');
		const question = await askToRemove(page, 'Reis');
		await question.getByRole('button', { name: 'Endgültig entfernen' }).click();

		await expect.poll(() => gets).toBeGreaterThan(1);
		await expect(sheet).toHaveCount(0);
		await expect(onShelf(page, 'Reis')).toHaveCount(0);
	});

	test('a quantity tap shows at once, rolls back on failure and refreshes the shopping count', async ({
		page,
	}) => {
		const item = {
			id: '11111111-1111-4111-8111-111111111111',
			wgId: FIXTURE_WG.id,
			name: 'Reis',
			quantity: 3,
			unit: 'pack',
			threshold: 2,
			category: 'kitchen',
			lastDecrementedAt: null,
			decrementCount30d: 0,
			createdAt: '2026-09-20T10:00:00.000Z',
			updatedAt: '2026-09-23T10:00:00.000Z',
		};
		let serverQuantity = item.quantity;
		let shoppingCount = 0;
		let failNext = true;
		let releaseConsume: () => void = () => {};
		const consumeGate = new Promise<void>((resolve) => {
			releaseConsume = resolve;
		});

		await setupMember(page);
		await page.route(`**/api/wg/${FIXTURE_WG.shareCode}/dashboard*`, (route) =>
			route.fulfill({
				json: { openShoppingCount: shoppingCount, dueChores: [], dueRecurringExpenses: [] },
			}),
		);
		await page.route(`**/api/wg/${FIXTURE_WG.shareCode}/inventory`, async (route) => {
			if (route.request().method() !== 'GET') return route.continue();
			const current = { ...item, quantity: serverQuantity };
			await route.fulfill({
				json: {
					items: [current],
					grouped: { bathroom: [], kitchen: [current], cleaning: [], other: [] },
				},
			});
		});
		await page.route(
			`**/api/wg/${FIXTURE_WG.shareCode}/inventory/${item.id}/consume`,
			async (route) => {
				await consumeGate;
				if (failNext) {
					failNext = false;
					return route.fulfill({ status: 500, json: { error: 'boom' } });
				}
				serverQuantity = 2;
				shoppingCount = 1;
				await route.fulfill({
					json: {
						item: { ...item, quantity: 2 },
						clamped: false,
						warning: null,
						autoPushedShoppingItemId: 'shopping-1',
					},
				});
			},
		);

		await navigateToFeature(page, `/wg/${FIXTURE_WG.shareCode}/supplies`);
		await dismissOnboarding(page);
		const sheet = await openSupply(page, 'Reis');
		const minus = sheet.getByRole('button', { name: 'Reis um eins verringern' });
		const stock = sheet.locator('[aria-live="polite"]');
		await expect(stock).toContainText('3 Packungen');

		await minus.click();
		// The response is still held at the gate: the display is optimistic.
		await expect(stock).toContainText('2 Packungen');
		releaseConsume();
		await expect(page.getByText('Aktualisierung fehlgeschlagen.')).toBeVisible();
		await expect(stock).toContainText('3 Packungen');

		await minus.click();
		await expect(stock).toContainText('2 Packungen');
		await closeSheet(sheet);
		await expect(page.getByRole('link', { name: /^Liste, 1 offen/ })).toBeVisible();
	});

	test('an inventory delete can be cancelled without deleting the item', async ({ page }) => {
		const item = {
			id: '11111111-1111-4111-8111-111111111111',
			wgId: FIXTURE_WG.id,
			name: 'Reis',
			quantity: 5,
			unit: 'pack',
			threshold: 1,
			category: 'kitchen',
			lastDecrementedAt: null,
			decrementCount30d: 0,
			createdAt: '2026-09-20T10:00:00.000Z',
			updatedAt: '2026-09-23T10:00:00.000Z',
		};
		let deleteCalls = 0;

		await setupMember(page);
		await page.route(`**/api/wg/${FIXTURE_WG.shareCode}/inventory`, async (route) => {
			if (route.request().method() !== 'GET') return route.continue();
			await route.fulfill({
				json: {
					items: [item],
					grouped: { bathroom: [], kitchen: [item], cleaning: [], other: [] },
				},
			});
		});
		await page.route(`**/api/wg/${FIXTURE_WG.shareCode}/inventory/${item.id}`, async (route) => {
			if (route.request().method() !== 'DELETE') return route.continue();
			deleteCalls += 1;
			await route.fulfill({ json: { ok: true } });
		});

		await navigateToFeature(page, `/wg/${FIXTURE_WG.shareCode}/supplies`);
		await dismissOnboarding(page);
		await openSupply(page, 'Reis');
		const question = await askToRemove(page, 'Reis');
		await question.getByRole('button', { name: 'Abbrechen' }).click();

		await expect(question).toHaveCount(0);
		await expect(page.getByRole('button', { name: 'Weitere Aktionen: Reis' })).toBeFocused();
		expect(deleteCalls).toBe(0);
	});

	test('an edit sends only the fields that changed', async ({ page }) => {
		const item = {
			id: '11111111-1111-4111-8111-111111111111',
			wgId: FIXTURE_WG.id,
			name: 'Spülmittel',
			quantity: 3,
			unit: 'litre',
			threshold: 2,
			category: 'kitchen',
			lastDecrementedAt: null,
			decrementCount30d: 0,
			createdAt: '2026-09-20T10:00:00.000Z',
			updatedAt: '2026-09-23T10:00:00.000Z',
		};
		const bodies: unknown[] = [];

		await setupMember(page);
		await page.route(`**/api/wg/${FIXTURE_WG.shareCode}/inventory`, async (route) => {
			if (route.request().method() !== 'GET') return route.continue();
			await route.fulfill({
				json: {
					items: [item],
					grouped: { bathroom: [], kitchen: [item], cleaning: [], other: [] },
				},
			});
		});
		await page.route(`**/api/wg/${FIXTURE_WG.shareCode}/inventory/${item.id}`, async (route) => {
			if (route.request().method() !== 'PATCH') return route.continue();
			const body = route.request().postDataJSON() as { name: string };
			bodies.push(body);
			await route.fulfill({ json: { item: { ...item, name: body.name } } });
		});

		await navigateToFeature(page, `/wg/${FIXTURE_WG.shareCode}/supplies`);
		await dismissOnboarding(page);
		await openSupply(page, 'Spülmittel');
		await page.getByRole('button', { name: 'Spülmittel bearbeiten' }).click();
		await page.locator('#inventory-name').fill('Spüli');
		await page.getByRole('button', { name: 'Vorrat speichern' }).click();

		// A housemate's newer threshold or unit is not reset by values the form only displayed.
		await expect.poll(() => bodies).toEqual([{ name: 'Spüli' }]);
	});

	test('a restock tap announces the new quantity in the item sheet and in the quick restock sheet', async ({
		page,
	}) => {
		const item: InventoryItemDto = {
			id: '11111111-1111-4111-8111-111111111111',
			wgId: FIXTURE_WG.id,
			name: 'Reis',
			quantity: 3,
			unit: 'pack',
			threshold: 1,
			category: 'kitchen',
			lastDecrementedAt: null,
			decrementCount30d: 2,
			createdAt: '2026-09-20T10:00:00.000Z',
			updatedAt: '2026-09-23T10:00:00.000Z',
		};
		let quantity = item.quantity;

		await setupMember(page);
		await page.route(`**/api/wg/${FIXTURE_WG.shareCode}/inventory`, async (route) => {
			if (route.request().method() !== 'GET') return route.continue();
			const current = { ...item, quantity };
			await route.fulfill({
				json: { items: [current], grouped: groupItemsByCategory([current]) },
			});
		});
		await page.route(`**/api/wg/${FIXTURE_WG.shareCode}/inventory/${item.id}`, async (route) => {
			if (route.request().method() !== 'PATCH') return route.continue();
			quantity += 1;
			await route.fulfill({ json: { item: { ...item, quantity, decrementCount30d: undefined } } });
		});

		await navigateToFeature(page, `/wg/${FIXTURE_WG.shareCode}/supplies`);
		await dismissOnboarding(page);

		// The regions exist before the tap, so only the text change is announced.
		const itemSheet = await openSupply(page, 'Reis');
		const itemRegion = itemSheet.locator('[aria-live="polite"]');
		await expect(itemRegion).toContainText('3 Packungen');
		await itemSheet.getByRole('button', { name: 'Reis um eins erhöhen' }).click();
		await expect(itemRegion).toContainText('4 Packungen');
		await closeSheet(itemSheet);

		await page.getByRole('button', { name: 'Schnell nachfüllen' }).click();
		const drawer = page
			.locator('[data-slot="drawer-popup"]')
			.filter({ hasText: 'Schnell nachfüllen' });
		const sheetRegion = drawer.locator('[aria-live="polite"]');
		await expect(sheetRegion).toContainText('4 Packungen da');
		await drawer.getByRole('button', { name: 'Reis um 1 Packung erhöhen' }).click();
		await expect(sheetRegion).toContainText('5 Packungen da');
	});

	test('a scarce supply goes onto the shopping list with one tap', async ({ page }) => {
		const item: InventoryItemDto = {
			id: '11111111-1111-4111-8111-111111111111',
			wgId: FIXTURE_WG.id,
			name: 'Reis',
			quantity: 1,
			unit: 'pack',
			threshold: 2,
			category: 'kitchen',
			lastDecrementedAt: null,
			decrementCount30d: 0,
			createdAt: '2026-09-20T10:00:00.000Z',
			updatedAt: '2026-09-23T10:00:00.000Z',
		};
		const list: unknown[] = [];
		const keys: (string | undefined)[] = [];
		let releaseFirst: () => void = () => {};
		const firstGate = new Promise<void>((resolve) => {
			releaseFirst = resolve;
		});

		await setupMember(page);
		await page.route(`**/api/wg/${FIXTURE_WG.shareCode}/inventory`, (route) =>
			route.fulfill({ json: { items: [item], grouped: groupItemsByCategory([item]) } }),
		);
		await page.route(`**/api/wg/${FIXTURE_WG.shareCode}/shopping`, async (route) => {
			const request = route.request();
			if (request.method() !== 'POST') return route.fulfill({ json: { items: list } });
			keys.push(request.headers()['idempotency-key']);
			if (keys.length === 1) {
				await firstGate;
				return route.fulfill({ status: 503, json: { error: 'server_error' } });
			}
			const added = {
				...(request.postDataJSON() as object),
				id: '22222222-2222-4222-8222-222222222222',
				addedByMemberId: FIXTURE_WG.memberId,
				boughtAt: null,
				boughtByMemberId: null,
				createdAt: '2026-09-27T10:00:00.000Z',
			};
			list.push(added);
			await route.fulfill({ status: 201, json: { item: added } });
		});

		await navigateToFeature(page, `/wg/${FIXTURE_WG.shareCode}/supplies`);
		await dismissOnboarding(page);
		const add = page.getByRole('button', { name: 'Auf die Liste: Reis' });
		const mark = entry(page, 'Reis').getByText('Auf der Liste');
		await add.click();
		// The mark is a promise to everybody in the flat: it waits for the server.
		await expect(add).toHaveAttribute('aria-busy', 'true');
		await expect(mark).toHaveCount(0);
		releaseFirst();
		await expect(page.getByText('„Reis“ konnte nicht auf die Einkaufsliste')).toBeVisible();
		await expect(add).toBeVisible();

		await page.getByRole('button', { name: 'Erneut versuchen' }).click();
		await expect(mark).toBeVisible();
		await expect(onShelf(page, 'Reis')).toBeFocused();
		await expect.poll(() => list).toHaveLength(1);
		expect(list[0]).toMatchObject({ name: 'Reis', quantity: '2 Packungen' });
		// The retry of an unclear failure carries the same key, so it can not add the item twice.
		expect(keys[1]).toBe(keys[0]);
	});
});
