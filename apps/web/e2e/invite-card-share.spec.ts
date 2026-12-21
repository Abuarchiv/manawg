// The invite card on the WG home sends the invitation in one tap.
// Why: a creator who skipped the invite step only invites later if the card makes it effortless.

import { expect, type Page, test } from '@playwright/test';
import {
	dismissOnboarding,
	EMPTY_DASHBOARD,
	mockDashboard,
	mockUnreadCount,
	navigateToFeature,
	SOLO_WG,
	setupMember,
	skipUnlessFixtures,
} from './support/helpers';

const SOLO_BASE = `/api/wg/${SOLO_WG.shareCode}`;
const INVITE_URL = /\/invite\/fixture-invite-token01/;

interface Handed {
	shared: string[];
	copied: string[];
}

/** Records what leaves the card. `sheet` is the device's share sheet: missing, or its answer. */
async function device(page: Page, sheet: 'missing' | 'sends' | 'cancelled'): Promise<void> {
	await page.addInitScript((answer) => {
		const handed: Handed = { shared: [], copied: [] };
		(window as unknown as { __handed: Handed }).__handed = handed;
		const share = async (data: { text: string }) => {
			handed.shared.push(data.text);
			if (answer === 'cancelled') throw new DOMException('closed', 'AbortError');
		};
		const define = (name: string, value: unknown) =>
			Object.defineProperty(navigator, name, { value, configurable: true });
		define('share', answer === 'missing' ? undefined : share);
		define('canShare', answer === 'missing' ? undefined : () => true);
		define('clipboard', { writeText: async (text: string) => void handed.copied.push(text) });
	}, sheet);
}

const handed = (page: Page) =>
	page.evaluate(() => (window as unknown as { __handed: Handed }).__handed);

async function openCard(page: Page): Promise<void> {
	await setupMember(page);
	await mockDashboard(page, SOLO_BASE, EMPTY_DASHBOARD);
	await mockUnreadCount(page, SOLO_BASE);
	await navigateToFeature(page, `/wg/${SOLO_WG.shareCode}`);
	await dismissOnboarding(page);
	await expect(page.locator('[data-invite-card-link]')).toHaveText(INVITE_URL);
}

const shareButton = (page: Page) =>
	page.getByRole('button', { name: /^Link teilen: Einladung in / });
const whatsappLink = (page: Page) => page.getByRole('link', { name: /^Per WhatsApp teilen/ });
const copyButton = (page: Page) => page.getByRole('button', { name: 'Einladungslink kopieren' });

test.describe('invite card sharing', () => {
	skipUnlessFixtures();

	test('one tap opens the share sheet with the invite text and link', async ({ page }) => {
		await device(page, 'sends');
		await openCard(page);
		await expect(whatsappLink(page)).toHaveCount(0);
		await shareButton(page).click();
		await expect(page.getByText('Einladung geteilt')).toBeVisible();
		const { shared, copied } = await handed(page);
		expect(shared).toHaveLength(1);
		expect(shared[0]).toMatch(INVITE_URL);
		expect(shared[0]).toContain('Komm in unsere WG');
		expect(copied).toEqual([]);
	});

	test('a cancelled share sheet reports nothing and copies nothing', async ({ page }) => {
		await device(page, 'cancelled');
		await openCard(page);
		await shareButton(page).click();
		await expect.poll(async () => (await handed(page)).shared.length).toBe(1);
		await expect(shareButton(page)).toBeEnabled();
		await expect(page.getByText('Einladung geteilt')).toHaveCount(0);
		expect((await handed(page)).copied).toEqual([]);
	});

	test('without a share sheet one tap opens WhatsApp with the invite text', async ({ page }) => {
		await device(page, 'missing');
		await page.context().route('https://wa.me/**', (route) => route.fulfill({ body: 'WhatsApp' }));
		await openCard(page);
		await expect(shareButton(page)).toHaveCount(0);
		await expect(copyButton(page)).toBeVisible();
		const popup = page.waitForEvent('popup');
		await whatsappLink(page).click();
		const chat = await popup;
		await chat.waitForURL('https://wa.me/**');
		const text = new URL(chat.url()).searchParams.get('text');
		expect(text).toMatch(INVITE_URL);
		expect(text).toContain('Komm in unsere WG');
	});

	test('without a share sheet one tap copies the bare link', async ({ page }) => {
		await device(page, 'missing');
		await openCard(page);
		await copyButton(page).click();
		await expect(page.getByText('Einladungslink kopiert')).toBeVisible();
		const { copied } = await handed(page);
		expect(copied).toEqual([await page.locator('[data-invite-card-link]').textContent()]);
	});

	for (const sheet of ['sends', 'missing'] as const) {
		test(`the send action leads the card on a narrow phone (share sheet: ${sheet})`, async ({
			page,
		}) => {
			await page.setViewportSize({ width: 320, height: 568 });
			await device(page, sheet);
			await openCard(page);
			const main = sheet === 'sends' ? shareButton(page) : whatsappLink(page);
			await expect(main).toBeInViewport({ ratio: 1 });
			const [mainBox, copyBox] = [await main.boundingBox(), await copyButton(page).boundingBox()];
			if (!mainBox || !copyBox) throw new Error('both actions are laid out');
			expect(mainBox.height).toBeGreaterThanOrEqual(48);
			expect(mainBox.height).toBeGreaterThan(copyBox.height);
			expect(mainBox.y + mainBox.height).toBeLessThanOrEqual(copyBox.y);
			expect(copyBox.x + copyBox.width).toBeLessThanOrEqual(320);
			expect(
				await page.evaluate(() => document.documentElement.scrollWidth),
				'no sideways scrolling',
			).toBeLessThanOrEqual(320);
		});
	}
});
