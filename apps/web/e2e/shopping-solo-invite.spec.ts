// A creator alone in the WG keeps one quiet invite below the shopping list once an item is saved.
// Why: the first item is a concrete reason to share the list, but adding the next one comes first.

import { expect, type Page, test } from '@playwright/test';
import {
	dismissOnboarding,
	EMPTY_DASHBOARD,
	FIXTURE_WG,
	mockDashboard,
	mockUnreadCount,
	navigateToFeature,
	SOLO_WG,
	setupMember,
	skipUnlessFixtures,
} from './support/helpers';

const SOLO_BASE = `/api/wg/${SOLO_WG.shareCode}`;
const DUO_BASE = `/api/wg/${FIXTURE_WG.shareCode}`;
const HINT = 'Lade deine Mitbewohner ein, dann können sie auch Sachen auf die Liste setzen.';
const EMPTY_HINT = 'Du bist noch allein in der WG.';
const ITEM = {
	id: '7d4c2b1a-3e5f-4a6b-8c9d-0e1f2a3b4c5d',
	addedByMemberId: SOLO_WG.memberId,
	name: 'Hafermilch',
	quantity: null,
	boughtAt: null,
	boughtByMemberId: null,
	createdAt: '2026-12-18T08:00:00.000Z',
	updatedAt: '2026-12-18T08:00:00.000Z',
};

/** Shopping list of `base`: empty until a POST succeeds (or `saved` starts true); `failSave` answers 500. */
async function mockShopping(
	page: Page,
	base: string,
	{ saved = false, failSave = false }: { saved?: boolean; failSave?: boolean } = {},
): Promise<void> {
	let has = saved;
	await page.route(`**${base}/shopping*`, (route) => {
		const method = route.request().method();
		if (method === 'GET') return route.fulfill({ json: { items: has ? [ITEM] : [] } });
		if (method !== 'POST') return route.continue();
		if (failSave) return route.fulfill({ status: 500, json: { error: 'internal' } });
		has = true;
		return route.fulfill({ json: { item: ITEM } });
	});
	await mockDashboard(page, base, EMPTY_DASHBOARD);
	await mockUnreadCount(page, base);
}

async function open(page: Page, shareCode: string): Promise<void> {
	await navigateToFeature(page, `/wg/${shareCode}/shopping`);
	await dismissOnboarding(page);
}

async function addItem(page: Page): Promise<void> {
	await page.getByLabel('Artikel-Name').fill('Hafermilch');
	await page.getByLabel('Artikel-Name').press('Enter');
}

test.describe('shopping solo invite', () => {
	skipUnlessFixtures();

	test.beforeEach(async ({ page }) => {
		await setupMember(page);
	});

	test('the first saved item swaps the empty-list invite for one below the list, also after reload', async ({
		page,
	}) => {
		await mockShopping(page, SOLO_BASE);
		await open(page, SOLO_WG.shareCode);
		await expect(page.getByText(EMPTY_HINT)).toBeVisible();
		await expect(page.getByText(HINT)).toHaveCount(0);

		await addItem(page);
		await expect(page.locator('[data-shopping-row]')).toContainText('Hafermilch');
		await expect(page.getByText(HINT)).toBeVisible();
		// One prompt at a time, and the field keeps focus for the next item.
		await expect(page.getByText(EMPTY_HINT)).toHaveCount(0);
		await expect(page.getByLabel('Artikel-Name')).toBeFocused();
		await expect(
			page.getByRole('button', { name: 'Mitbewohner einladen', exact: true }),
		).toHaveCount(1);

		await page.reload();
		await dismissOnboarding(page);
		await expect(page.getByText(HINT)).toBeVisible();
	});

	test('a failed save shows no list invite', async ({ page }) => {
		await mockShopping(page, SOLO_BASE, { failSave: true });
		await open(page, SOLO_WG.shareCode);
		await addItem(page);
		await expect(page.locator('[data-shopping-row]')).toHaveCount(0);
		await expect(page.getByText(EMPTY_HINT)).toBeVisible();
		await expect(page.getByText(HINT)).toHaveCount(0);
	});

	test('closing the hint keeps it closed after reload and leaves focus on the page', async ({
		page,
	}) => {
		await mockShopping(page, SOLO_BASE, { saved: true });
		await open(page, SOLO_WG.shareCode);
		await page.getByRole('button', { name: 'Einladungshinweis ausblenden' }).click();
		await expect(page.getByText(HINT)).toHaveCount(0);
		await expect(page.locator('body')).not.toBeFocused();
		await page.reload();
		await dismissOnboarding(page);
		await expect(page.locator('[data-shopping-row]')).toContainText('Hafermilch');
		await expect(page.getByText(HINT)).toHaveCount(0);
	});

	test('a WG with a second active member shows no hint below the list', async ({ page }) => {
		await mockShopping(page, DUO_BASE, { saved: true });
		await open(page, FIXTURE_WG.shareCode);
		await expect(page.locator('[data-shopping-row]')).toHaveCount(1);
		await expect(page.getByText(HINT)).toHaveCount(0);
	});

	test('sharing needs a tap, a cancelled sheet stays silent and the text carries no items', async ({
		page,
	}) => {
		await page.addInitScript(() => {
			const shared: string[] = [];
			let calls = 0;
			(window as unknown as { __shared: string[] }).__shared = shared;
			Object.defineProperty(navigator, 'canShare', { value: () => true, configurable: true });
			Object.defineProperty(navigator, 'share', {
				value: async (data: { text: string }) => {
					calls += 1;
					if (calls === 1) throw new DOMException('cancelled', 'AbortError');
					shared.push(data.text);
				},
				configurable: true,
			});
		});
		const sharedTexts = () =>
			page.evaluate(() => (window as unknown as { __shared: string[] }).__shared);
		await mockShopping(page, SOLO_BASE, { saved: true });
		await open(page, SOLO_WG.shareCode);
		await expect(page.getByText(HINT)).toBeVisible();
		expect(await sharedTexts()).toEqual([]);

		const invite = page.getByRole('button', { name: 'Mitbewohner einladen', exact: true });
		await invite.click();
		await expect(invite).toBeEnabled();
		await expect(page.getByText('Einladung geteilt')).toHaveCount(0);
		expect(await sharedTexts()).toEqual([]);

		await invite.click();
		await expect(page.getByText('Einladung geteilt')).toBeVisible();
		const [text] = await sharedTexts();
		expect(text).toContain('/invite/');
		expect(text).not.toContain('Hafermilch');
	});
});
