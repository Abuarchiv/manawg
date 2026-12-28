// Start page history: its row counts what is new, and inside a line marks where the last visit ended,
// from a browser-local marker.
// Why: the marker must not move on a quick reload, and only ever to the server time of a payload
// that was actually shown. Otherwise entries nobody has read would count as known.

import { expect, type Page, test } from '@playwright/test';
import {
	dismissOnboarding,
	FIXTURE_WG,
	mockDashboard,
	mockUnreadCount,
	navigateToFeature,
	setupMember,
	skipUnlessFixtures,
} from './support/helpers';

test.describe('start page since last visit', () => {
	skipUnlessFixtures();

	const BASE = `/api/wg/${FIXTURE_WG.shareCode}`;
	const KEY = `manawg:start-last-seen:${FIXTURE_WG.id}:${FIXTURE_WG.memberId}`;
	const NOW = Date.parse('2026-11-09T12:00:00.000Z');
	const minutesAgo = (minutes: number) => new Date(NOW - minutes * 60_000).toISOString();
	const MARKER_NOW = new Date(NOW).toISOString();
	const history = (page: Page) => page.getByRole('button', { name: /^Verlauf/ });
	const feed = (page: Page) => page.getByRole('main');
	const line = (page: Page) => feed(page).getByText('Den Rest kennst du schon');

	function paid(memberId: string, memberName: string, subject: string, minutes: number) {
		return {
			kind: 'expense',
			timestamp: minutesAgo(minutes),
			memberId,
			memberName,
			text: subject,
			subject,
			amountCents: 900,
			currency: 'EUR',
		};
	}

	function dashboard() {
		return {
			generatedAt: new Date(NOW).toISOString(),
			balances: [],
			spendByDay: [],
			totalSpendByCurrency: {},
			weekSpendByCurrency: {},
			monthSpendByCurrency: {},
			openShoppingCount: 0,
			openShoppingTop: [],
			dueChores: [],
			activity: [
				paid('mina', 'Mina', 'Kinoabend', 10),
				// Own and newer than Blumen: it must not make Blumen count as already seen.
				paid(FIXTURE_WG.memberId, FIXTURE_WG.memberName, 'Eigener Einkauf', 15),
				paid('mina', 'Mina', 'Blumen', 20),
				paid('mina', 'Mina', 'Altes Zeug', 120),
			],
			myOpenAnnouncements: [],
			dueRecurringExpenses: [],
			absentMembers: [],
			setup: {
				choreCount: 1,
				hasExpense: true,
				hasShoppingItem: true,
				hasAnnouncement: true,
				notificationsEnabled: false,
			},
		};
	}

	async function open(page: Page, seed: string | null) {
		await page.clock.install({ time: new Date(NOW) });
		await setupMember(page);
		await page.addInitScript(
			([key, value]) => {
				if (value && !localStorage.getItem(key as string))
					localStorage.setItem(key as string, value);
			},
			[KEY, seed],
		);
		await mockDashboard(page, BASE, dashboard());
		await mockUnreadCount(page, BASE);
		await navigateToFeature(page, `/wg/${FIXTURE_WG.shareCode}`);
		await dismissOnboarding(page);
	}

	test('a line separates what is new from what was already seen', async ({ page }) => {
		await open(page, minutesAgo(60));
		// The own purchase is no news.
		await expect(history(page)).toHaveAccessibleName(/2 neu$/);
		await history(page).click();
		await expect(line(page)).toBeVisible();
		await expect(feed(page)).toContainText(
			/Kinoabend.*Eigener Einkauf.*Blumen.*Den Rest kennst du schon.*Altes Zeug/,
		);
	});

	test('without a marker nothing is called known and the marker is written', async ({ page }) => {
		await open(page, null);
		await expect(history(page)).toHaveAccessibleName('Verlauf');
		await history(page).click();
		await expect(feed(page).getByText('Altes Zeug')).toBeVisible();
		await expect(line(page)).toHaveCount(0);
		await expect
			.poll(() => page.evaluate((key) => localStorage.getItem(key), KEY))
			.toBe(MARKER_NOW);
	});

	test('nothing newer than the marker leaves the feed without a line', async ({ page }) => {
		await open(page, MARKER_NOW);
		await expect(history(page)).toHaveAccessibleName('Verlauf');
		await history(page).click();
		await expect(feed(page).getByText('Altes Zeug')).toBeVisible();
		await expect(line(page)).toHaveCount(0);
		await expect(feed(page).getByRole('link', { name: 'Ganzen Verlauf ansehen' })).toHaveAttribute(
			'href',
			`/wg/${FIXTURE_WG.shareCode}/activity`,
		);
	});

	test('a quick reload keeps the line, six visible seconds clear it', async ({ page }) => {
		await open(page, minutesAgo(60));
		await expect(history(page)).toHaveAccessibleName(/2 neu$/);

		await page.clock.runFor(2_000);
		await page.reload();
		await dismissOnboarding(page);
		await history(page).click();
		await expect(line(page)).toBeVisible();
		expect(await page.evaluate((key) => localStorage.getItem(key), KEY)).toBe(minutesAgo(60));

		// The line of the running visit stays even though the marker moves on, to the payload's
		// server time and not to the phone's clock.
		await page.clock.runFor(6_000);
		await expect(line(page)).toBeVisible();
		expect(await page.evaluate((key) => localStorage.getItem(key), KEY)).toBe(MARKER_NOW);

		// The open row stays open over a reload.
		await page.reload();
		await dismissOnboarding(page);
		await expect(feed(page).getByText('Blumen')).toBeVisible();
		await expect(line(page)).toHaveCount(0);
	});

	test('leaving in the app after six visible seconds keeps the marker moved', async ({ page }) => {
		await open(page, minutesAgo(60));
		await history(page).click();
		await expect(line(page)).toBeVisible();
		await page.clock.runFor(6_000);
		await feed(page).getByRole('link', { name: 'Ganzen Verlauf ansehen' }).click();
		await page.waitForURL(/\/activity$/);
		expect(await page.evaluate((key) => localStorage.getItem(key), KEY)).toBe(MARKER_NOW);
		await page.goBack();
		await dismissOnboarding(page);
		// The list is still open where it was left.
		await expect(feed(page).getByText('Blumen')).toBeVisible();
		await expect(line(page)).toHaveCount(0);
	});

	test('time spent hidden does not count as seen', async ({ page }) => {
		await open(page, minutesAgo(60));
		await expect(history(page)).toHaveAccessibleName(/2 neu$/);
		const setVisibility = (state: 'hidden' | 'visible') =>
			page.evaluate((value) => {
				Object.defineProperty(document, 'visibilityState', { value, configurable: true });
				document.dispatchEvent(new Event('visibilitychange'));
			}, state);
		const stored = () => page.evaluate((key) => localStorage.getItem(key), KEY);

		await page.clock.runFor(2_000);
		await setVisibility('hidden');
		await page.clock.runFor(8_000);
		expect(await stored()).toBe(minutesAgo(60));

		await setVisibility('visible');
		await page.clock.runFor(2_000);
		expect(await stored()).toBe(minutesAgo(60));
		await page.clock.runFor(1_500);
		expect(await stored()).toBe(MARKER_NOW);
	});
});
