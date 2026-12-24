// Calendar: deleting an event from its sheet leaves keyboard focus inside the page.
// Why: the row of the event is gone, so without a target focus would drop to <body> (WCAG 2.4.3).

import { expect, type Page, test } from '@playwright/test';
import {
	dismissOnboarding,
	FIXTURE_WG,
	navigateToFeature,
	pickCalendarDay,
	setupMember,
	skipUnlessFixtures,
} from './support/helpers';

const startsAt = new Date(
	Math.floor((Date.now() + 24 * 60 * 60 * 1000) / 60_000) * 60_000,
).toISOString();
const event = {
	id: '44444444-4444-4444-8444-444444444444',
	title: 'Plenum',
	description: null,
	startsAt,
	endsAt: null,
	allDay: false,
	location: null,
	recurrence: null,
	wgId: FIXTURE_WG.id,
	createdByMemberId: FIXTURE_WG.memberId,
	createdAt: startsAt,
	updatedAt: startsAt,
};

type Place = 'calendar' | 'chores';

async function openEvents(page: Page, place: Place): Promise<void> {
	await setupMember(page);
	let deleted = false;
	await page.route(`**/api/wg/${FIXTURE_WG.shareCode}/events*`, (route) =>
		route.fulfill({ json: { events: deleted ? [] : [event] } }),
	);
	await page.route(`**/api/wg/${FIXTURE_WG.shareCode}/events/**`, async (route) => {
		if (route.request().method() === 'DELETE') deleted = true;
		await route.fulfill({ json: route.request().method() === 'DELETE' ? {} : { events: [event] } });
	});
	// A flat without chores still sees its events on the Plan page.
	await page.route(`**/api/wg/${FIXTURE_WG.shareCode}/chores*`, (route) =>
		route.fulfill({ json: { chores: [] } }),
	);
	await navigateToFeature(page, `/wg/${FIXTURE_WG.shareCode}/${place}`);
	await dismissOnboarding(page);
	// The calendar lists the chosen day, the Plan page the days ahead.
	if (place === 'calendar') await pickCalendarDay(page, startsAt);
}

const focusIsInsideMain = (page: Page) =>
	page.evaluate(
		() => document.activeElement !== document.body && !!document.activeElement?.closest('main'),
	);

test.describe('calendar focus after closing the event sheet', () => {
	skipUnlessFixtures();

	for (const place of ['calendar', 'chores'] as const) {
		for (const viewport of [
			{ width: 390, height: 844 },
			{ width: 1280, height: 800 },
		]) {
			test(`deleting an event keeps focus on the ${place} page (${viewport.width}px)`, async ({
				page,
			}) => {
				await page.setViewportSize(viewport);
				await openEvents(page, place);

				const row = page.getByRole('button', { name: 'Plenum' }).first();
				await row.focus();
				await page.keyboard.press('Enter');
				await page.getByRole('button', { name: 'Weitere Aktionen' }).focus();
				await page.keyboard.press('Enter');
				await page.getByRole('menuitem', { name: 'Termin löschen' }).focus();
				await page.keyboard.press('Enter');
				await page.getByRole('alertdialog').getByRole('button', { name: 'Löschen' }).focus();
				await page.keyboard.press('Enter');

				await expect(page.getByRole('button', { name: 'Plenum' })).toHaveCount(0);
				await expect.poll(() => focusIsInsideMain(page)).toBe(true);
			});
		}

		test(`closing the sheet with Escape returns focus to the event row on the ${place} page`, async ({
			page,
		}) => {
			await openEvents(page, place);

			const row = page.getByRole('button', { name: 'Plenum' }).first();
			await row.focus();
			await page.keyboard.press('Enter');
			await expect(page.getByRole('heading', { name: 'Termin', exact: true })).toBeVisible();
			await page.keyboard.press('Escape');

			await expect(row).toBeFocused();
		});
	}
});
