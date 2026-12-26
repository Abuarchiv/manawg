// New event: day and time named in the title are filled in, removably, and never replace what
// was set by hand.

import { expect, type Page, test } from '@playwright/test';
import {
	dismissOnboarding,
	FIXTURE_WG,
	mockUnreadCount,
	navigateToFeature,
	setupMember,
	skipUnlessFixtures,
} from './support/helpers';
import { setEnglishLocale } from './support/i18n';

const BASE = `/api/wg/${FIXTURE_WG.shareCode}`;

async function openForm(page: Page) {
	await navigateToFeature(page, `/wg/${FIXTURE_WG.shareCode}/calendar`);
	await dismissOnboarding(page);
	await page.getByRole('button', { name: 'Add event' }).click();
	const drawer = page.getByRole('dialog');
	return {
		drawer,
		title: drawer.getByLabel('Title', { exact: true }),
		date: drawer.getByLabel('Date', { exact: true }),
		time: drawer.getByLabel('Time', { exact: true }),
		pill: drawer.getByRole('button', { name: /From the title/ }),
	};
}

test.describe('event date and time from the title', () => {
	skipUnlessFixtures();

	test.beforeEach(async ({ page, context, baseURL }) => {
		// A Wednesday, 14:00 in Berlin.
		await page.clock.install({ time: new Date('2026-10-14T12:00:00Z') });
		await setEnglishLocale(context, baseURL ?? 'http://localhost:3101');
		await setupMember(page);
		await mockUnreadCount(page, BASE);
		await page.route(`**${BASE}/events*`, (route) =>
			route.request().method() === 'GET'
				? route.fulfill({ json: { events: [] } })
				: route.fulfill({ status: 500, json: { error: 'server_error' } }),
		);
		await page.route(`**${BASE}/chores*`, (route) => route.fulfill({ json: { chores: [] } }));
		await page.route(`**${BASE}/calendar-subscription*`, (route) =>
			route.fulfill({ json: { subscription: null } }),
		);
	});

	test('fills day and time, and the pill takes them back', async ({ page }) => {
		const { title, date, time, pill } = await openForm(page);
		await title.fill('Dinner Saturday 7pm');
		await expect(pill).toBeVisible();
		await expect(date).toHaveValue('2026-10-17');
		await expect(time).toHaveValue('19:00');
		await pill.click();
		await expect(pill).toHaveCount(0);
		await expect(date).toHaveValue('2026-10-14');
		await expect(time).toHaveValue('15:00');
	});

	test('another day keeps the time from the title', async ({ page }) => {
		const { drawer, title, date, time } = await openForm(page);
		await title.fill('Dinner Saturday 7pm');
		const days = drawer.locator('fieldset button');
		// The selected Saturday first, then Sunday.
		for (const [index, day] of [
			[3, '2026-10-17'],
			[4, '2026-10-18'],
		] as const) {
			await days.nth(index).click();
			await expect(date).toHaveValue(day);
			await expect(time).toHaveValue('19:00');
		}
	});

	test('a time set by hand stays and is saved', async ({ page }) => {
		const { drawer, title, date, time } = await openForm(page);
		await title.fill('Dinner');
		await time.fill('18:00');
		await title.fill('Dinner Saturday 7pm');
		await expect(date).toHaveValue('2026-10-17');
		await expect(time).toHaveValue('18:00');
		const saved = page.waitForRequest(
			(request) => request.method() === 'POST' && request.url().includes(`${BASE}/events`),
		);
		await drawer.getByRole('button', { name: 'Save event' }).click();
		expect((await saved).postDataJSON().startsAt).toBe('2026-10-17T16:00:00.000Z');
	});
});
