import { expect, test } from '@playwright/test';
import {
	dismissOnboarding,
	FIXTURE_WG,
	navigateToFeature,
	setupMember,
	skipUnlessFixtures,
} from './support/helpers';

test.describe('shopping checkbox hitarea', () => {
	// The check is 24px wide and made for one thumb: an invisible pseudo-element extends it across the
	// whole picture, and nothing on it (photo, avatar) may cover it.
	test('shopping item checkbox takes taps across the whole picture', async ({ page }) => {
		skipUnlessFixtures();
		await page.route(`**/api/wg/${FIXTURE_WG.shareCode}/shopping`, async (route) => {
			if (route.request().method() !== 'GET') {
				await route.continue();
				return;
			}
			await route.fulfill({
				status: 200,
				contentType: 'application/json',
				body: JSON.stringify({
					items: [
						{
							id: 'hitarea-item',
							name: 'Milch',
							quantity: null,
							addedByMemberId: FIXTURE_WG.memberId,
							boughtAt: null,
							boughtByMemberId: null,
							createdAt: new Date().toISOString(),
						},
					],
				}),
			});
		});
		await setupMember(page);
		await navigateToFeature(page, `/wg/${FIXTURE_WG.shareCode}/shopping`);
		await dismissOnboarding(page);

		const checkbox = page.getByRole('checkbox', { name: 'Milch erledigen' });
		await expect(checkbox).toBeVisible();

		// The tick svg is decorative: the checkbox role already exposes the checked state.
		const indicator = checkbox.locator('[data-slot="checkbox-indicator"]');
		await expect(indicator).toHaveAttribute('aria-hidden', 'true');
		await expect(indicator.locator('title')).toHaveCount(0);

		const box = await checkbox.boundingBox();
		if (!box) throw new Error('checkbox has no bounding box');
		const middle = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
		const points = [
			{ x: box.x - 80, y: middle.y },
			{ x: box.x + box.width + 6, y: middle.y },
			{ x: middle.x, y: box.y - 6 },
			{ x: middle.x, y: box.y + box.height + 60 },
		];
		const hits = await page.evaluate(
			(targets) =>
				targets.map(({ x, y }) => {
					const el = document.elementFromPoint(x, y);
					return Boolean(el?.closest('[data-slot="checkbox"]'));
				}),
			points,
		);
		expect(hits).toEqual([true, true, true, true]);
	});
});

test.describe('household list UI', () => {
	test('retries a committed shopping edit after its response is lost with the same key', async ({
		page,
	}) => {
		skipUnlessFixtures();
		const { shareCode, memberId } = FIXTURE_WG;
		let item = {
			id: 'shopping-edit-retry',
			name: 'Milch',
			quantity: '1 Packung',
			addedByMemberId: memberId,
			boughtAt: null,
			boughtByMemberId: null,
			createdAt: '2026-10-01T10:00:00.000Z',
			updatedAt: '2026-10-01T10:00:00.000Z',
		};
		const keys: string[] = [];
		let committedKey: string | null = null;
		await page.route(`**/api/wg/${shareCode}/shopping`, (route) =>
			route.fulfill({ json: { items: [item] } }),
		);
		await page.route(`**/api/wg/${shareCode}/shopping/${item.id}`, (route) => {
			const key = route.request().headers()['idempotency-key'] ?? '';
			keys.push(key);
			if (key === committedKey) return route.fulfill({ json: { item } });
			const body = route.request().postDataJSON();
			if (body.expectedUpdatedAt !== item.updatedAt)
				return route.fulfill({ status: 409, json: { error: 'shopping_item_changed' } });
			item = {
				...item,
				name: body.name,
				quantity: body.quantity,
				updatedAt: '2026-10-01T11:00:00.000Z',
			};
			committedKey = key;
			return route.abort('connectionreset');
		});
		await setupMember(page);
		await navigateToFeature(page, `/wg/${shareCode}/shopping`);
		await dismissOnboarding(page);
		await page.getByRole('button', { name: 'Artikelaktionen: Milch' }).click();
		const form = page.getByRole('dialog').locator('form');
		await form.getByLabel('Name', { exact: true }).fill('Hafermilch');
		const save = form.getByRole('button', { name: 'Speichern', exact: true });
		await save.click();
		await expect(form.getByRole('alert')).toBeVisible();
		await expect(save).toBeEnabled();
		await save.click();
		await expect.poll(() => keys.length).toBe(2);
		expect(keys[0]).not.toBe('');
		expect(keys[1]).toBe(keys[0]);
		await expect(page.getByRole('dialog')).toBeHidden();
		await expect(page.getByRole('button', { name: 'Artikelaktionen: Hafermilch' })).toBeVisible();
	});

	test('locks shopping edit fields while saving and preserves them for a retry after failure', async ({
		page,
	}) => {
		skipUnlessFixtures();
		const { shareCode, memberId } = FIXTURE_WG;
		let item = {
			id: 'shopping-edit-pending',
			name: 'Milch',
			quantity: '1 Packung',
			addedByMemberId: memberId,
			boughtAt: null,
			boughtByMemberId: null,
			createdAt: '2026-10-01T10:00:00.000Z',
			updatedAt: '2026-10-01T10:00:00.000Z',
		};
		const response = Promise.withResolvers<void>();
		let patchCalls = 0;
		let submitted: unknown;
		await page.route(`**/api/wg/${shareCode}/shopping`, (route) =>
			route.fulfill({ json: { items: [item] } }),
		);
		await page.route(`**/api/wg/${shareCode}/shopping/${item.id}`, async (route) => {
			patchCalls += 1;
			submitted = route.request().postDataJSON();
			if (patchCalls === 1) {
				await response.promise;
				return route.fulfill({ status: 503, json: { error: 'unexpected_error' } });
			}
			item = { ...item, name: 'Hafermilch', quantity: '2 Packungen' };
			return route.fulfill({ json: { item } });
		});
		await setupMember(page);
		await navigateToFeature(page, `/wg/${shareCode}/shopping`);
		await dismissOnboarding(page);
		await page.getByRole('button', { name: 'Artikelaktionen: Milch' }).click();
		const form = page.getByRole('dialog').locator('form');
		const name = form.getByLabel('Name', { exact: true });
		const quantity = form.getByLabel('Menge (optional)', { exact: true });
		await name.fill('Hafermilch');
		await quantity.fill('2 Packungen');
		try {
			await form.getByRole('button', { name: 'Speichern', exact: true }).click();
			await expect(name).toBeDisabled();
			await expect(quantity).toBeDisabled();
			await expect(form).toHaveAttribute('aria-busy', 'true');
			await expect(form.getByRole('button', { name: 'Speichert…' })).toBeDisabled();
		} finally {
			response.resolve();
		}
		await expect(name).toBeEnabled();
		await expect(quantity).toBeEnabled();
		await expect(name).toHaveValue('Hafermilch');
		await expect(quantity).toHaveValue('2 Packungen');
		await expect(form.getByRole('alert')).toBeVisible();
		await form.getByRole('button', { name: 'Speichern', exact: true }).click();
		await expect(page.getByRole('dialog')).toBeHidden();
		await expect(page.getByRole('button', { name: 'Artikelaktionen: Hafermilch' })).toBeVisible();
		expect(patchCalls).toBe(2);
		expect(submitted).toMatchObject({ name: 'Hafermilch', quantity: '2 Packungen' });
	});

	skipUnlessFixtures();

	const shareCode = FIXTURE_WG.shareCode;
	const memberId = FIXTURE_WG.memberId;

	test('removing an item is asked for by name', async ({ page }) => {
		const itemName = 'Milch';
		await setupMember(page);
		await page.route(`**/api/wg/${shareCode}/shopping`, (route) =>
			route.fulfill({
				json: {
					items: [
						{
							id: 'sh-1',
							addedByMemberId: memberId,
							name: itemName,
							quantity: null,
							boughtAt: null,
							boughtByMemberId: null,
							createdAt: new Date().toISOString(),
						},
					],
					members: { [memberId]: { name: FIXTURE_WG.memberName, color: null } },
				},
			}),
		);

		await navigateToFeature(page, `/wg/${shareCode}/shopping`);
		await dismissOnboarding(page);
		await page.getByRole('button', { name: `Artikelaktionen: ${itemName}` }).click();
		const drawer = page.getByRole('dialog');
		await drawer.getByRole('button', { name: `Weitere Aktionen: ${itemName}` }).click();
		await page.getByRole('menuitem', { name: 'Artikel entfernen' }).click();
		// The question names the item, so the short label of its button is clear.
		await expect(
			page
				.getByRole('dialog', { name: `„${itemName}“ endgültig entfernen?` })
				.getByRole('button', { name: 'Endgültig entfernen' }),
		).toBeVisible();
	});

	test('inventory + button applies the PATCH response without waiting for a follow-up refetch', async ({
		page,
	}) => {
		const items = [
			{
				id: 'inv-1',
				wgId: FIXTURE_WG.id,
				name: 'Spülmittel',
				quantity: 5,
				unit: 'piece',
				threshold: 1,
				category: 'cleaning',
				decrementCount30d: 0,
				lastDecrementedAt: null,
				createdAt: new Date().toISOString(),
				updatedAt: new Date().toISOString(),
			},
		];
		await setupMember(page);
		let getCount = 0;
		await page.route(`**/api/wg/${shareCode}/inventory`, async (route) => {
			getCount += 1;
			if (getCount > 1) {
				// The background re-sync fired after the mutation. Make it slow so a
				// regression that goes back to waiting on this GET (instead of the
				// PATCH response) would fail this test.
				await new Promise((resolve) => setTimeout(resolve, 1500));
			}
			return route.fulfill({ json: { items } });
		});
		await page.route(`**/api/wg/${shareCode}/inventory/inv-1`, (route) => {
			if (route.request().method() !== 'PATCH') return route.fallback();
			const updated = { ...items[0], quantity: 6 };
			return route.fulfill({ json: { item: updated } });
		});

		await navigateToFeature(page, `/wg/${shareCode}/supplies`);
		await dismissOnboarding(page);
		const place = page.locator('[data-inventory-item]', { hasText: 'Spülmittel' });
		await place.click();
		await page.getByRole('button', { name: 'Spülmittel um eins erhöhen' }).click();
		// The row behind the sheet shows the stored quantity, not the optimistic one of the sheet.
		await expect(page.locator('li').filter({ has: place })).toContainText('6 Stück', {
			timeout: 600,
		});
	});
});
