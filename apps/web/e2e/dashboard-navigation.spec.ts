// Start overview navigation from cards and shortcuts.
// Why: Every card must lead to the matching feature view.

import { expect, type Page, test } from '@playwright/test';
import {
	dismissOnboarding,
	FIXTURE_WG,
	mockDashboard,
	mockUnreadCount,
	navigateToFeature,
	setupMember,
} from './support/helpers';

test.describe('daily overview navigation', () => {
	const BASE = `/api/wg/${FIXTURE_WG.shareCode}`;
	const nav = (page: Page) => page.getByRole('navigation', { name: 'WG Hauptnavigation' });
	// The chat is a full screen with its own header: the tab bar is collapsed there but stays
	// mounted and keeps the count, so it is read by its markup.
	const hiddenChatLink = (page: Page) =>
		page.locator(`nav[data-app-chrome] a[href="/wg/${FIXTURE_WG.shareCode}/chat"]`);

	test('keeps the calendar under Plan and shows the confirmed unread count', async ({ page }) => {
		await setupMember(page);
		let unreadReads = 0;
		let dashboardReads = 0;
		await page.route(`**${BASE}/dashboard`, (route) => {
			dashboardReads += 1;
			return route.fulfill({
				status: 200,
				json: { openShoppingCount: 0, dueChores: [], dueRecurringExpenses: [] },
			});
		});
		await page.route(`**${BASE}/chat/unread-count`, (route) => {
			unreadReads += 1;
			return route.fulfill({ status: 200, json: { count: 7, overflow: false } });
		});

		await navigateToFeature(page, `/wg/${FIXTURE_WG.shareCode}/calendar`);
		await dismissOnboarding(page);

		await expect(page.getByRole('link', { name: 'Zurück zu Plan' })).toHaveAttribute(
			'href',
			`/wg/${FIXTURE_WG.shareCode}/chores`,
		);
		await expect(nav(page).getByRole('link', { name: 'Plan' })).toHaveAttribute(
			'aria-current',
			'location',
		);
		await expect(nav(page).getByRole('link', { name: /^Chat\s*, 7 ungelesen$/ })).toBeVisible();
		await expect(page.getByText('0 WG-Termine', { exact: true })).toBeVisible();
		await expect(page.getByRole('button', { name: /, Putzplan$/ }).first()).toBeVisible();
		await expect(nav(page).getByRole('link')).toHaveCount(5);
		await expect.poll(() => unreadReads).toBe(1);
		// Read once, for the due chores on the Plan tab.
		await expect.poll(() => dashboardReads).toBe(1);
	});

	test('does not fabricate a zero for an unavailable count', async ({ page }) => {
		await setupMember(page);
		await mockDashboard(page, BASE, {
			openShoppingCount: 0,
			dueChores: [],
			dueRecurringExpenses: [],
		});
		await page.route(`**${BASE}/chat/unread-count`, (route) =>
			route.fulfill({ status: 503, json: { error: 'temporarily_unavailable' } }),
		);
		const failedRead = page.waitForResponse(`**${BASE}/chat/unread-count`);

		await navigateToFeature(page, `/wg/${FIXTURE_WG.shareCode}/calendar`);
		await dismissOnboarding(page);
		await failedRead;

		await expect(nav(page).getByRole('link', { name: 'Chat', exact: true })).toHaveText('Chat');
	});

	test('shows no badge for a confirmed zero', async ({ page }) => {
		await setupMember(page);
		await mockDashboard(page, BASE, {
			openShoppingCount: 0,
			dueChores: [],
			dueRecurringExpenses: [],
		});
		await mockUnreadCount(page, BASE);
		const read = page.waitForResponse(`**${BASE}/chat/unread-count`);

		await navigateToFeature(page, `/wg/${FIXTURE_WG.shareCode}/calendar`);
		await dismissOnboarding(page);
		await read;

		await expect(nav(page).getByRole('link', { name: 'Chat', exact: true })).toHaveText('Chat');
	});

	test('keeps unread count after a failed chat read acknowledgement', async ({ page }) => {
		await setupMember(page);
		await mockDashboard(page, BASE, {
			openShoppingCount: 0,
			dueChores: [],
			dueRecurringExpenses: [],
		});
		await page.route(`**${BASE}/chat/unread-count`, (route) =>
			route.fulfill({ status: 200, json: { count: 6, overflow: false } }),
		);
		let readAcknowledgements = 0;
		await page.route(`**${BASE}/chat/read`, (route) => {
			readAcknowledgements += 1;
			return route.fulfill({ status: 503, json: { error: 'temporarily_unavailable' } });
		});

		await navigateToFeature(page, `/wg/${FIXTURE_WG.shareCode}/chat`);
		await dismissOnboarding(page);

		await expect(hiddenChatLink(page)).toContainText('6 ungelesen');
		await expect.poll(() => readAcknowledgements).toBeGreaterThan(0);

		// Back out of the chat: the unconfirmed read must not have cleared the count.
		await page.getByRole('link', { name: 'Chat schließen' }).click();
		await expect(nav(page).getByRole('link', { name: /^Chat\s*, 6 ungelesen$/ })).toBeVisible();
	});

	test('refreshes the Chat count after a successful read acknowledgement', async ({ page }) => {
		await setupMember(page);
		await mockDashboard(page, BASE, {
			openShoppingCount: 0,
			dueChores: [],
			dueRecurringExpenses: [],
		});
		let unreadReads = 0;
		let acknowledged = false;
		let readAcknowledgements = 0;
		let markReadStarted: () => void = () => {};
		let releaseRead: () => void = () => {};
		const readStarted = new Promise<void>((resolve) => {
			markReadStarted = resolve;
		});
		const readGate = new Promise<void>((resolve) => {
			releaseRead = resolve;
		});
		await page.route(`**${BASE}/chat/unread-count`, (route) => {
			unreadReads += 1;
			return route.fulfill({
				status: 200,
				json: {
					count: acknowledged ? 0 : 6,
					exactCount: acknowledged ? 0 : 6,
					overflow: false,
				},
			});
		});
		await page.route(`**${BASE}/chat/read`, async (route) => {
			readAcknowledgements += 1;
			markReadStarted();
			await readGate;
			acknowledged = true;
			return route.fulfill({ status: 200, json: { ok: true } });
		});
		await navigateToFeature(page, `/wg/${FIXTURE_WG.shareCode}/chat`);
		await dismissOnboarding(page);
		const chat = hiddenChatLink(page);
		await expect(chat).toContainText('6 ungelesen');
		await readStarted;
		await expect(chat).toContainText('6 ungelesen');
		releaseRead();
		await expect.poll(() => readAcknowledgements).toBeGreaterThan(0);
		await expect.poll(() => unreadReads).toBeGreaterThan(1);
		await expect(chat).toHaveText('Chat');

		await page.getByRole('link', { name: 'Chat schließen' }).click();
		await expect(nav(page).getByRole('link', { name: 'Chat', exact: true })).toBeVisible();
	});

	test('announces the exact unread total while keeping the visible badge capped', async ({
		page,
	}) => {
		await setupMember(page);
		await page.route(`**${BASE}/chat/unread-count`, (route) =>
			route.fulfill({
				status: 200,
				json: { count: 99, exactCount: 147, overflow: true },
			}),
		);

		await navigateToFeature(page, `/wg/${FIXTURE_WG.shareCode}`);
		await dismissOnboarding(page);
		const chat = nav(page).getByRole('link', { name: /^Chat\s*, 147 ungelesen$/ });
		await expect(chat).toBeVisible();
		await expect(chat.getByText('9+', { exact: true })).toBeVisible();
	});

	test('respects motion and contrast preferences and fits tablet widths', async ({
		page,
		browserName,
	}, testInfo) => {
		test.skip(
			browserName !== 'chromium',
			'Drives prefers-reduced-transparency through a CDP session, which only Chromium offers.',
		);
		await setupMember(page);
		await mockDashboard(page, BASE, {
			openShoppingCount: 0,
			dueChores: [],
			dueRecurringExpenses: [],
		});
		await page.route(`**${BASE}/chat/unread-count`, (route) =>
			route.fulfill({
				status: 200,
				json: { count: 99, exactCount: 147, overflow: true },
			}),
		);

		await page.setViewportSize({ width: 390, height: 844 });
		await page.emulateMedia({ contrast: 'more', reducedMotion: 'reduce' });
		await navigateToFeature(page, `/wg/${FIXTURE_WG.shareCode}/calendar`);
		await dismissOnboarding(page);

		const chat = nav(page).getByRole('link', { name: /^Chat\s*, 147 ungelesen$/ });
		const back = page.getByRole('link', { name: 'Zurück zu Plan' });
		await expect(chat).toBeVisible();
		await expect(back).toBeVisible();
		const mobilePreferences = await page.evaluate(() => ({
			reducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
			increasedContrast: window.matchMedia('(prefers-contrast: more)').matches,
		}));
		expect(mobilePreferences).toEqual({ reducedMotion: true, increasedContrast: true });
		const transitionMilliseconds = await chat.evaluate((node) => {
			const value = getComputedStyle(node).transitionDuration.split(',')[0] ?? '0s';
			const duration = Number.parseFloat(value);
			return value.endsWith('ms') ? duration : duration * 1000;
		});
		expect(transitionMilliseconds).toBeLessThanOrEqual(0.01);
		await page.screenshot({ path: testInfo.outputPath('a11y-contrast-reduced-motion.png') });

		const cdp = await page.context().newCDPSession(page);
		await cdp.send('Emulation.setEmulatedMedia', {
			features: [{ name: 'prefers-reduced-transparency', value: 'reduce' }],
		});
		const reducesTransparency = await page.evaluate(
			() => window.matchMedia('(prefers-reduced-transparency: reduce)').matches,
		);
		expect(reducesTransparency).toBe(true);
		await page.screenshot({ path: testInfo.outputPath('a11y-reduced-transparency.png') });
		await cdp.detach();

		for (const width of [768, 1024]) {
			await page.setViewportSize({ width, height: 1024 });
			await page.emulateMedia({ contrast: 'no-preference', reducedMotion: 'no-preference' });
			const layout = await page.evaluate(() => ({
				viewport: document.documentElement.clientWidth,
				page: document.documentElement.scrollWidth,
			}));
			expect(layout.page).toBeLessThanOrEqual(layout.viewport);
			await expect(chat).toBeVisible();
			await expect(back).toBeVisible();
			await page.screenshot({ path: testInfo.outputPath(`calendar-tablet-${width}.png`) });
		}
	});

	test('marks cached counts stale when the refresh fails', async ({ page }) => {
		await setupMember(page);
		await mockDashboard(page, BASE, {
			openShoppingCount: 0,
			dueChores: [],
			dueRecurringExpenses: [],
		});
		let unreadReads = 0;
		await page.route(`**${BASE}/chat/unread-count`, (route) => {
			unreadReads += 1;
			return route.fulfill(
				unreadReads === 1
					? { status: 200, json: { count: 8, overflow: false } }
					: { status: 503, json: { error: 'temporarily_unavailable' } },
			);
		});

		await navigateToFeature(page, `/wg/${FIXTURE_WG.shareCode}/calendar`);
		await dismissOnboarding(page);

		const chat = nav(page).getByRole('link', { name: /^Chat\s*, 8 ungelesen$/ });
		await expect(chat).toBeVisible();
		await page.evaluate(() => {
			// Focus refreshes are throttled to 10 s after a successful fetch; jump past it.
			const now = Date.now;
			Date.now = () => now() + 60_000;
			window.dispatchEvent(new Event('focus'));
		});
		await expect.poll(() => unreadReads).toBe(2);
		await expect(
			nav(page).getByRole('link', {
				name: /^Chat\s*, 8 ungelesen, Stand möglicherweise veraltet$/,
			}),
		).toBeVisible();
	});

	test('public Calendar page belongs to the Plan tab', async ({ page }) => {
		await page.goto('/discover/calendar', { waitUntil: 'domcontentloaded' });

		const publicNav = page.getByRole('navigation', { name: 'Öffentliche Hauptnavigation' });
		await expect(publicNav.getByRole('link', { name: 'Plan' })).toHaveAttribute(
			'aria-current',
			'location',
		);
		await expect(publicNav.getByRole('link')).toHaveCount(5);
		await expect(page.getByRole('heading', { name: 'Kalender', level: 1 })).toBeAttached();
	});

	test('keeps all tabs visible at 320 and 390 pixels in both themes', async ({
		page,
	}, testInfo) => {
		await setupMember(page);
		await page.route(`**${BASE}/chat/unread-count`, (route) =>
			route.fulfill({ status: 200, json: { count: 4, overflow: false } }),
		);

		for (const theme of ['light', 'dark'] as const) {
			for (const width of [320, 390]) {
				await page.setViewportSize({ width, height: 844 });
				await page.emulateMedia({ colorScheme: theme });
				await navigateToFeature(page, `/wg/${FIXTURE_WG.shareCode}/calendar`);
				await dismissOnboarding(page);

				for (const name of [/^Start$/, /^Plan/, /^Einkauf$/, /^Geld$/, /^Chat\s*, 4 ungelesen$/]) {
					await expect(nav(page).getByRole('link', { name })).toBeInViewport({ ratio: 1 });
				}
				await expect(page.getByRole('link', { name: 'Zurück zu Plan' })).toBeInViewport({
					ratio: 1,
				});
				const layout = await page.evaluate(() => ({
					viewport: document.documentElement.clientWidth,
					page: document.documentElement.scrollWidth,
				}));
				expect(layout.page).toBeLessThanOrEqual(layout.viewport);
				await page.screenshot({ path: testInfo.outputPath(`calendar-${width}-${theme}.png`) });
			}
		}
	});
});
