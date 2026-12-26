import { expect, type Page, test } from '@playwright/test';
import {
	dismissOnboarding,
	FIXTURE_WG,
	navigateToFeature,
	setupMember,
	skipUnlessFixtures,
	waitForHydration,
} from './support/helpers';

type Post = { body: unknown; key: string | undefined };

const item = (id: string, name: string, quantity: string | null = null) => ({
	id,
	name,
	quantity,
	addedByMemberId: FIXTURE_WG.memberId,
	boughtAt: null,
	boughtByMemberId: null,
	createdAt: new Date().toISOString(),
});

/** One open "Milch"; `refuse` names the entry whose first POST runs into the write limit. */
async function openShopping(
	page: Page,
	{ refuse = '', also = [] as string[] } = {},
): Promise<Post[]> {
	const items = [
		item('paste-milk', 'Milch'),
		...also.map((name, index) => item(`paste-also-${index}`, name)),
	];
	const posts: Post[] = [];
	let refused = false;
	await page.route(`**/api/wg/${FIXTURE_WG.shareCode}/shopping`, async (route) => {
		const request = route.request();
		if (request.method() === 'GET') {
			await route.fulfill({ json: { items } });
			return;
		}
		const body = request.postDataJSON() as { name: string; quantity?: string };
		posts.push({ body, key: request.headers()['idempotency-key'] });
		if (body.name === refuse && !refused) {
			refused = true;
			await route.fulfill({ status: 429, json: { error: 'rate_limited' } });
			return;
		}
		const created = item(`paste-${posts.length}`, body.name, body.quantity ?? null);
		items.push(created);
		await route.fulfill({ status: 201, json: { item: created, warning: null } });
	});
	await setupMember(page);
	await navigateToFeature(page, `/wg/${FIXTURE_WG.shareCode}/shopping`);
	await dismissOnboarding(page);
	return posts;
}

/** A list from elsewhere waits in the tab's storage; the address only says that one does. */
async function handOver(page: Page, text: string): Promise<void> {
	await page.evaluate(
		(value) =>
			sessionStorage.setItem(
				'manawg:handed-prefill',
				JSON.stringify({ target: 'shopping', text: value, list: true }),
			),
		text,
	);
	await page.goto(`/wg/${FIXTURE_WG.shareCode}/shopping?handed=1`);
}

async function pasteInto(page: Page, text: string): Promise<void> {
	await waitForHydration(page, '[aria-label="Artikel-Name"]');
	await expect(page.getByRole('checkbox', { name: 'Milch erledigen' })).toBeVisible();
	await page.getByRole('textbox', { name: 'Artikel-Name' }).evaluate((field, value) => {
		const data = new DataTransfer();
		data.setData('text/plain', value);
		field.dispatchEvent(
			new ClipboardEvent('paste', { clipboardData: data, bubbles: true, cancelable: true }),
		);
	}, text);
}

test.describe('paste a list into the shopping field', () => {
	test.beforeEach(skipUnlessFixtures);

	test('adds only the ticked entries that are not on the list yet', async ({ page }) => {
		const posts = await openShopping(page);
		await pasteInto(page, 'Milch\n2 Eier\nBrot\nButter');

		const sheet = page.getByRole('dialog', { name: 'Liste einfügen' });
		await expect(sheet.getByRole('checkbox')).toHaveCount(3);
		await expect(sheet).toContainText('Schon auf der Liste: Milch');
		expect(posts).toHaveLength(0);

		await sheet.getByRole('checkbox', { name: 'Butter' }).uncheck();
		await sheet.getByRole('button', { name: '2 hinzufügen' }).click();

		await expect(sheet).toBeHidden();
		expect(posts.map((post) => post.body)).toEqual([
			{ name: 'Eier', quantity: '2' },
			{ name: 'Brot' },
		]);
		expect(new Set(posts.map((post) => post.key)).size).toBe(2);
		await expect(page.getByRole('checkbox', { name: 'Eier erledigen' })).toBeVisible();
		await expect(page.getByRole('checkbox', { name: 'Brot erledigen' })).toBeVisible();
		await expect(page.getByRole('textbox', { name: 'Artikel-Name' })).toHaveValue('');
	});

	test('keeps a refused entry and the rest, and sends it again with the same key', async ({
		page,
	}) => {
		const posts = await openShopping(page, { refuse: 'Brot' });
		await pasteInto(page, 'Eier\nBrot\nButter');

		const sheet = page.getByRole('dialog', { name: 'Liste einfügen' });
		await sheet.getByRole('button', { name: '3 hinzufügen' }).press('Enter');

		await expect(sheet.getByRole('alert')).toBeVisible();
		await expect(sheet.getByRole('checkbox')).toHaveCount(2);
		expect(posts).toHaveLength(2);
		// Keyboard and screen reader stay in the dialog.
		await expect(sheet.getByRole('button', { name: '2 hinzufügen' })).toBeFocused();

		await sheet.getByRole('button', { name: '2 hinzufügen' }).click();
		await expect(sheet).toBeHidden();
		expect(posts.map((post) => post.body)).toEqual([
			{ name: 'Eier' },
			{ name: 'Brot' },
			{ name: 'Brot' },
			{ name: 'Butter' },
		]);
		expect(posts[2]?.key).toBe(posts[1]?.key);
	});

	test('opens from a handed over list and can be taken as text instead', async ({ page }) => {
		const posts = await openShopping(page);
		await handOver(page, 'Milch\nEier\nBrot');

		const sheet = page.getByRole('dialog', { name: 'Liste einfügen' });
		await expect(sheet.getByRole('checkbox')).toHaveCount(2);
		await expect(page).not.toHaveURL(/handed=/);
		await sheet.getByRole('button', { name: 'Als Text einfügen' }).click();

		await expect(sheet).toBeHidden();
		await expect(page.getByRole('textbox', { name: 'Artikel-Name' })).toHaveValue(
			'Milch, Eier, Brot',
		);
		expect(posts).toHaveLength(0);
	});

	test('keeps the confirm button on a small screen with a long skip list', async ({ page }) => {
		await page.setViewportSize({ width: 320, height: 568 });
		const also = Array.from(
			{ length: 40 },
			(_, index) => `Vorratsartikel ${'x'.repeat(index + 1)}`,
		);
		await openShopping(page, { also });
		await pasteInto(page, [...also, 'Brot', 'Eier'].join('\n'));

		const sheet = page.getByRole('dialog', { name: 'Liste einfügen' });
		await expect(sheet.getByRole('checkbox')).toHaveCount(2);
		await expect(sheet.getByRole('checkbox', { name: 'Brot' })).toBeInViewport({ ratio: 1 });
		await expect(sheet.getByRole('button', { name: '2 hinzufügen' })).toBeInViewport({ ratio: 1 });
		await expect(sheet.getByRole('button', { name: 'Als Text einfügen' })).toBeInViewport({
			ratio: 1,
		});
	});

	// The field sends one item, so joining would make "Kaffee, Brot" a single name.
	test('a handed over item replaces text that is not sent yet', async ({ page }) => {
		await openShopping(page);
		await waitForHydration(page, '[aria-label="Artikel-Name"]');
		const field = page.getByRole('textbox', { name: 'Artikel-Name' });
		await field.fill('Kaffee');
		await handOver(page, 'Brot');

		await expect(field).toHaveValue('Brot');
		expect(await page.evaluate(() => sessionStorage.getItem('manawg:handed-prefill'))).toBeNull();
	});
});
