// Monthly statement at the narrowest phone width and on the printed page.
// Why: Long names, large text and a second currency must not push an amount out of view.

import { expect, type Page, test } from '@playwright/test';
import { FIXTURE_WG, navigateToFeature, setupMember, skipUnlessFixtures } from './support/helpers';
import { setEnglishLocale } from './support/i18n';

const OTHER_MEMBER_ID = '0ab8c8f2-5d03-4a84-aadc-4c5d7e8abf55';
const BASE = `/wg/${FIXTURE_WG.shareCode}`;
const LONG_NAME = 'Spuelmaschinenbeauftragte Alexandra';
/** A4 at 96 dpi without the print margins. */
const PRINT_WIDTH = 670;

const septemberExpense = {
	id: 'expense-fit-1',
	paidByMemberId: FIXTURE_WG.memberId,
	amountCents: 3000,
	currency: 'EUR',
	description: 'Groceries',
	category: 'groceries',
	occurredAt: '2026-09-14T10:00:00.000Z',
	splits: [
		{ debtorMemberId: FIXTURE_WG.memberId, amountCents: 1500, settledAt: null },
		{ debtorMemberId: OTHER_MEMBER_ID, amountCents: 1500, settledAt: null },
	],
};

const dollars = {
	...septemberExpense,
	id: 'expense-fit-2',
	currency: 'USD',
	occurredAt: '2026-08-20T10:00:00.000Z',
};

async function openStatement(
	page: Page,
	otherName?: string,
	extraExpenses: unknown[] = [],
): Promise<void> {
	await page.setViewportSize({ width: 320, height: 700 });
	await setupMember(page);
	if (otherName) {
		await page.route(`**/api/wg/${FIXTURE_WG.shareCode}/members`, (route) =>
			route.fulfill({
				json: {
					members: [
						{ id: FIXTURE_WG.memberId, name: FIXTURE_WG.memberName, color: null, active: true },
						{ id: OTHER_MEMBER_ID, name: otherName, color: null, active: true },
					],
					viewerIsAdmin: false,
				},
			}),
		);
	}
	await page.route(`**/api/wg/${FIXTURE_WG.shareCode}/expenses*`, (route) =>
		route.fulfill({ json: { expenses: [septemberExpense, ...extraExpenses], payments: [] } }),
	);
	await navigateToFeature(page, `${BASE}/statement?month=2026-09`);
}

/** Shows what "Save as PDF" prints. */
async function openPrintView(page: Page): Promise<void> {
	await page.setViewportSize({ width: PRINT_WIDTH, height: 950 });
	await page.emulateMedia({ media: 'print' });
}

async function expectNoSidewaysScroll(page: Page): Promise<void> {
	const root = await page.evaluate(() => ({
		scroll: document.documentElement.scrollWidth,
		client: document.documentElement.clientWidth,
	}));
	expect(root.scroll, 'the page does not scroll sideways').toBeLessThanOrEqual(root.client);
}

/** Every amount of the page ends inside the viewport; clipping would not show up as a scroll width. */
async function expectAmountsInView(page: Page): Promise<void> {
	const right = await page.locator('#main').evaluate((main) => {
		const texts = document.createTreeWalker(main, NodeFilter.SHOW_TEXT);
		const range = document.createRange();
		let furthest = 0;
		while (texts.nextNode()) {
			if (!/\d/.test(texts.currentNode.textContent ?? '')) continue;
			range.selectNodeContents(texts.currentNode);
			furthest = Math.max(furthest, range.getBoundingClientRect().right);
		}
		return furthest;
	});
	expect(right).toBeGreaterThan(0);
	expect(right, 'no amount is cut off').toBeLessThanOrEqual(page.viewportSize()?.width ?? 0);
}

async function expectBalancesFit(page: Page, balanceHeader: string): Promise<void> {
	const header = page.getByRole('columnheader', { name: balanceHeader, exact: true });
	await expect(header).toBeVisible();
	const right = await header.evaluate((th) => th.getBoundingClientRect().right);
	expect(right, 'the balance column ends on the page').toBeLessThanOrEqual(PRINT_WIDTH);
	await expectNoSidewaysScroll(page);
}

test.describe('Statement at 320px', () => {
	skipUnlessFixtures();

	test('statement text follows a 200% root font size without sideways page scroll', async ({
		page,
	}) => {
		await openStatement(page);
		const label = page.getByText('Dein Anteil im September', { exact: true });
		await expect(label).toBeVisible();
		const fontSize = () =>
			label.evaluate((element) => Number.parseFloat(getComputedStyle(element).fontSize));
		const normal = await fontSize();

		await page.evaluate(() => {
			document.documentElement.style.fontSize = '200%';
		});

		expect(await fontSize()).toBeGreaterThanOrEqual(normal * 1.9);
		await expectNoSidewaysScroll(page);
		await expectAmountsInView(page);
	});

	for (const { width, size } of [
		{ width: 390, size: '150%' },
		{ width: 320, size: '125%' },
	]) {
		test(`long names and amounts keep room at ${width}px and ${size} text`, async ({ page }) => {
			await openStatement(page, LONG_NAME, [
				{ ...septemberExpense, id: 'expense-fit-3', amountCents: 123456789 },
			]);
			await page.setViewportSize({ width, height: 700 });
			await page.evaluate((fontSize) => {
				document.documentElement.style.fontSize = fontSize;
			}, size);
			const name = page
				.getByRole('region', { name: 'Wer hat bezahlt' })
				.getByText(LONG_NAME, { exact: true });
			await expect(name).toBeVisible();
			const room = await name.evaluate((element) => ({
				width: element.getBoundingClientRect().width,
				rem: Number.parseFloat(getComputedStyle(document.documentElement).fontSize),
			}));
			expect(room.width, 'the member name keeps at least 2rem of room').toBeGreaterThanOrEqual(
				room.rem * 2,
			);
			await expectNoSidewaysScroll(page);
			await expectAmountsInView(page);
		});
	}

	test('the page shows what is owed and the transfer from debtor to creditor', async ({ page }) => {
		await openStatement(page);
		const owed = page
			.getByText('Du bekommst insgesamt', { exact: true })
			.locator('xpath=following-sibling::*');
		await expect(owed).toContainText(/15,00\s€/);

		const transfers = page
			.getByRole('region', { name: 'Offen aus allen Monaten' })
			.getByRole('listitem');
		await expect(transfers).toHaveCount(1);
		await expect(transfers.first()).toContainText('Mina an dich');
		await expect(transfers.first()).toContainText(/15,00\s€/);
	});

	test('open amounts in two currencies show one line each', async ({ page }) => {
		await openStatement(page, undefined, [dollars]);
		await expect(page.getByText('Du bekommst insgesamt', { exact: true })).toHaveCount(2);
		await expect(
			page.getByRole('region', { name: 'Offen aus allen Monaten' }).getByRole('listitem'),
		).toHaveCount(2);
		await expectNoSidewaysScroll(page);
		await expectAmountsInView(page);
	});
});

test.describe('Statement balances in print', () => {
	skipUnlessFixtures();

	test('the document shows the open status, signed balances and the transfer', async ({ page }) => {
		await openStatement(page);
		await openPrintView(page);
		const status = page.getByText('Status', { exact: true }).locator('xpath=following-sibling::dd');
		await expect(status).toHaveText('Offen');
		await expect(status).toHaveClass(/text-destructive/);

		const balanceOf = (name: string) =>
			page
				.getByRole('row')
				.filter({ has: page.getByRole('rowheader', { name: new RegExp(name) }) })
				.getByRole('listitem');
		const debtor = balanceOf('Mina');
		await expect(debtor).toHaveText(/^−15,00\s€$/);
		await expect(debtor).toHaveClass(/text-destructive/);
		const creditor = balanceOf(FIXTURE_WG.memberName);
		await expect(creditor).toHaveText(/^\+15,00\s€$/);
		await expect(creditor).toHaveClass(/text-settled/);

		await expect(page.getByRole('listitem').filter({ hasText: 'Mina an' })).toHaveText(
			/^Mina\s+an\s+Jonas\s*15,00\s€$/,
		);
	});

	test('open amounts in two currencies show one line each and fit', async ({ page }) => {
		await openStatement(page, undefined, [dollars]);
		await openPrintView(page);
		const row = page.getByRole('row').filter({ hasText: '$' }).first();
		await expect(row.getByRole('listitem')).toHaveCount(2);
		await expectBalancesFit(page, 'Offen');
	});

	for (const lang of ['de', 'en'] as const) {
		test(`balances fit with a long member name in ${lang}`, async ({ context, page, baseURL }) => {
			if (lang === 'en') await setEnglishLocale(context, baseURL ?? 'http://localhost:3112');
			await openStatement(page, LONG_NAME);
			await openPrintView(page);
			await expect(page.getByRole('rowheader', { name: new RegExp(LONG_NAME) })).toBeVisible();
			await expectBalancesFit(page, lang === 'en' ? 'Open' : 'Offen');
		});
	}
});
