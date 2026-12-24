// English calendar: event rows of the Plan page, month grid, event drawers, feed section and load errors.
// Why: Every calendar string ships in two languages; a missed one would show German chrome in English.

import { type BrowserContext, expect, type Page, test } from '@playwright/test';
import {
	dismissOnboarding,
	FIXTURE_WG,
	mockUnreadCount,
	navigateToFeature,
	pickCalendarDay,
	setupMember,
	skipUnlessFixtures,
} from './support/helpers';
import { expectNoGermanChrome, expectNoHorizontalOverflow, setEnglishLocale } from './support/i18n';

const BASE = `/api/wg/${FIXTURE_WG.shareCode}`;
const CALENDAR = `/wg/${FIXTURE_WG.shareCode}/calendar`;
const WIDTHS = [320, 390] as const;
const SCHEMES = ['light', 'dark'] as const;
const DAY_MS = 24 * 60 * 60 * 1000;
const HOUR_MS = 60 * 60 * 1000;

// Noon UTC of a day from today, so a one-hour event never runs into the next Berlin day.
function noonIn(offsetDays: number): number {
	const today = new Date();
	return Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() + offsetDays, 12);
}

const CLEANING_ROTA_DUE_AT = new Date(noonIn(2));

function calendarEvent(overrides: Record<string, unknown>) {
	const startsAt = new Date(noonIn(1)).toISOString();
	return {
		id: 'event',
		title: 'Event',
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
		...overrides,
	};
}

function allDayStart(offsetDays: number): string {
	const date = new Date(Date.now() + offsetDays * DAY_MS);
	return new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate())).toISOString();
}

async function prepare(
	page: Page,
	context: BrowserContext,
	baseURL: string | undefined,
	width: number,
	colorScheme: 'light' | 'dark',
	events = [
		calendarEvent({
			id: 'meeting',
			title: 'Flat meeting',
			endsAt: new Date(noonIn(1) + HOUR_MS).toISOString(),
			location: 'Kitchen',
			recurrence: 'FREQ=WEEKLY',
		}),
		calendarEvent({
			id: 'birthday',
			title: 'Lena’s birthday',
			startsAt: allDayStart(3),
			allDay: true,
		}),
	],
): Promise<void> {
	await setEnglishLocale(context, baseURL ?? 'http://localhost:3101');
	await setupMember(page);
	await mockUnreadCount(page, BASE);
	await page.route(`**${BASE}/events*`, (route) =>
		route.request().method() === 'GET' ? route.fulfill({ json: { events } }) : route.fallback(),
	);
	await page.route(`**${BASE}/chores*`, (route) =>
		route.fulfill({
			json: {
				chores: [
					{
						id: 'bathroom',
						title: 'Clean the bathroom',
						nextDueAt: CLEANING_ROTA_DUE_AT.toISOString(),
						// The Plan page reads the whole chore.
						intervalDays: 7,
						recurrenceType: 'days',
						assignedMemberId: null,
						lastCompletedAt: null,
						lastCompletedByName: null,
						openGapCountForAssignee: 0,
						updatedAt: CLEANING_ROTA_DUE_AT.toISOString(),
					},
				],
			},
		}),
	);
	await page.route(`**${BASE}/calendar-subscription*`, (route) =>
		route.fulfill({ json: { subscription: null } }),
	);
	await page.setViewportSize({ width, height: 780 });
	await page.emulateMedia({ colorScheme });
}

async function expectNoSidewaysScroll(page: Page, width: number): Promise<void> {
	if (width === 320) return expectNoHorizontalOverflow(page);
	const widths = await page.evaluate(() => ({
		scroll: document.documentElement.scrollWidth,
		client: document.documentElement.clientWidth,
	}));
	expect(widths.scroll).toBeLessThanOrEqual(widths.client);
}

test.describe('English calendar', () => {
	skipUnlessFixtures();

	for (const width of WIDTHS) {
		for (const scheme of SCHEMES) {
			const where = `${width}px ${scheme}`;

			test(`plan rows, month grid and drawers ${where}`, async ({ page, context, baseURL }) => {
				await prepare(page, context, baseURL, width, scheme);
				// The events of the next 30 days are rows of the Plan page.
				await navigateToFeature(page, `/wg/${FIXTURE_WG.shareCode}/chores`);
				await dismissOnboarding(page);
				await expect(page.getByRole('button', { name: 'Flat meeting' }).first()).toContainText(
					'weekly',
				);
				await expect(page.getByRole('button', { name: 'Lena’s birthday' }).first()).toContainText(
					'all day',
				);
				await expectNoGermanChrome(page);
				await expectNoSidewaysScroll(page, width);

				await navigateToFeature(page, CALENDAR);
				await dismissOnboarding(page);

				await expect(page.locator('html')).toHaveAttribute('lang', 'en-GB');
				await expect(page.getByRole('heading', { name: 'Calendar', level: 1 })).toHaveText(
					'Calendar',
				);
				await expect(page.getByText('2 flat events')).toBeAttached();
				await expect(page.getByRole('button', { name: 'Add event' })).toBeVisible();
				await expect(page.getByText('Subscribe to calendar')).toBeVisible();
				await expectNoGermanChrome(page);
				await expectNoSidewaysScroll(page, width);

				const grid = page.getByRole('grid');
				await expect(grid.getByRole('columnheader').first()).toHaveText('Mon');
				await expect(grid.getByRole('columnheader').nth(6)).toHaveText('Sun');
				await expect(page.getByRole('button', { name: 'Previous month' })).toBeVisible();
				await expect(page.getByRole('button', { name: 'Next month' })).toBeVisible();
				await pickCalendarDay(page, CLEANING_ROTA_DUE_AT.toISOString(), 'en-GB');
				await expect(page.locator('[data-day-cell][aria-label$=", cleaning rota"]')).toHaveCount(1);
				const dayList = page.getByRole('region', {
					name: 'Events on the selected day',
				});
				await expect(dayList.getByRole('link', { name: 'Clean the bathroom' })).toContainText(
					'Cleaning rota',
				);
				await expect(dayList.getByText('due', { exact: true })).toBeVisible();
				await expectNoGermanChrome(page);
				await expectNoSidewaysScroll(page, width);

				await pickCalendarDay(page, new Date(noonIn(1)).toISOString(), 'en-GB');
				await page.getByRole('button', { name: 'Flat meeting' }).first().click();
				const sheet = page.getByRole('dialog');
				await expect(sheet.getByRole('heading', { name: 'Event', exact: true })).toBeVisible();
				await expect(sheet.getByRole('heading', { name: 'Flat meeting' })).toBeVisible();
				await expect(sheet.getByText('Kitchen')).toBeVisible();
				await expect(sheet.getByText('Weekly')).toBeVisible();
				await expect(sheet.getByText(/^Added by /)).toBeVisible();
				await expectNoGermanChrome(page);
				await expectNoSidewaysScroll(page, width);
				await sheet.getByRole('button', { name: 'More actions' }).click();
				await expect(page.getByRole('menuitem', { name: 'Add to calendar app' })).toBeVisible();
				await expect(page.getByRole('menuitem', { name: 'Delete this date only' })).toBeVisible();
				await expectNoGermanChrome(page);
				await page.getByRole('menuitem', { name: 'Delete whole series' }).click();
				const confirm = page.getByRole('alertdialog');
				await expect(confirm.getByText('Delete whole series?')).toBeVisible();
				await expect(
					confirm.getByText('“Flat meeting” is deleted permanently, along'),
				).toBeVisible();
				await expectNoGermanChrome(page);
				await confirm.getByRole('button', { name: 'Cancel' }).click();

				await sheet.getByRole('button', { name: 'Edit', exact: true }).click();
				const edit = page.getByRole('dialog');
				await expect(edit.getByText('Edit event')).toBeVisible();
				await expect(edit.getByText('Change applies to')).toBeVisible();
				await expect(edit.getByRole('button', { name: /^Only .+/ })).toBeVisible();
				await expect(edit.getByLabel('Date', { exact: true })).toBeVisible();
				await edit.getByRole('button', { name: 'Whole series' }).click();
				await expect(edit.getByText('Series from')).toBeVisible();
				await expect(edit.getByLabel('Title', { exact: true })).toHaveValue('Flat meeting');
				await expect(edit.getByLabel('All day')).toBeVisible();
				await expect(edit.getByLabel('Time', { exact: true })).toBeVisible();
				await expect(edit.getByLabel('End', { exact: true })).toBeVisible();
				await expect(edit.getByLabel('Ends on')).toBeVisible();
				await expect(edit.getByLabel('Location')).toBeVisible();
				await expect(edit.getByLabel('Repeats')).toHaveValue('WEEKLY');
				await expect(edit.getByLabel('Note')).toBeVisible();
				await expect(edit.getByRole('button', { name: 'Save', exact: true })).toBeVisible();
				await expectNoGermanChrome(page);
				await expectNoSidewaysScroll(page, width);
				await edit.getByLabel('Title', { exact: true }).fill('Flat meeting moved');
				await edit.getByRole('button', { name: 'Close', exact: true }).click();
				const discard = page.getByRole('alertdialog');
				await expect(discard.getByText('Discard changes?')).toBeVisible();
				await expect(discard.getByText('Your changes have not been saved yet.')).toBeVisible();
				await expectNoGermanChrome(page);
				await discard.getByRole('button', { name: 'Keep editing' }).click();
				await expect(edit.getByLabel('Title', { exact: true })).toHaveValue('Flat meeting moved');
				await edit.getByRole('button', { name: 'Close', exact: true }).click();
				await discard.getByRole('button', { name: 'Discard', exact: true }).click();
				await expect(edit).toHaveCount(0);
			});

			test(`new event drawer and feed section ${where}`, async ({ page, context, baseURL }) => {
				await prepare(page, context, baseURL, width, scheme);
				await navigateToFeature(page, CALENDAR);
				await dismissOnboarding(page);

				await page.getByRole('button', { name: 'Add event' }).click();
				const drawer = page.getByRole('dialog');
				await expect(drawer.getByText('New event')).toBeVisible();
				for (const template of [
					'Birthday',
					'Flat dinner',
					'Visitors',
					'Party',
					'Flat meeting',
					'Rubbish out',
					'Meter reader',
					'Heating reading',
				]) {
					await expect(drawer.getByRole('button', { name: template })).toBeVisible();
				}
				await drawer.getByRole('button', { name: 'Rubbish out' }).click();
				await expect(drawer.getByLabel('Title', { exact: true })).toHaveValue(
					'Take out the rubbish',
				);
				await expect(drawer.getByLabel('Repeats')).toHaveValue('WEEKLY');
				await drawer.getByLabel('Title', { exact: true }).fill('');
				await drawer.getByRole('button', { name: 'Save event' }).click();
				await expect(drawer.getByText('The title is missing.')).toBeInViewport();
				await expectNoGermanChrome(page);
				await expectNoSidewaysScroll(page, width);
				await drawer.getByRole('button', { name: 'Close', exact: true }).click();

				await page.getByText('Subscribe to calendar').click();
				await expect(
					page.getByText(
						'New flat events appear in Apple Calendar or Google Calendar on their own.',
					),
				).toBeVisible();
				await expect(page.getByRole('button', { name: 'Create link' })).toBeInViewport();
				await expectNoGermanChrome(page);
				await expectNoSidewaysScroll(page, width);
			});
		}
	}

	test('the end-before-start error stays above the create footer', async ({
		page,
		context,
		baseURL,
	}) => {
		await prepare(page, context, baseURL, 390, 'light');
		await page.setViewportSize({ width: 390, height: 844 });
		await navigateToFeature(page, CALENDAR);
		await dismissOnboarding(page);
		await page.getByRole('button', { name: 'Add event' }).click();
		const drawer = page.getByRole('dialog');
		await drawer.getByLabel('Title', { exact: true }).fill('Plant swap');
		await drawer.getByLabel('Date', { exact: true }).fill('2030-01-10');
		await drawer.getByLabel('Time', { exact: true }).fill('10:00');
		await drawer.getByLabel('End', { exact: true }).fill('09:00');
		await drawer.getByRole('button', { name: 'Save event' }).click();
		await expect(drawer.getByText('The end time is before the start time.')).toBeInViewport();
	});

	test('the end-before-start error stays above the edit footer', async ({
		page,
		context,
		baseURL,
	}) => {
		await prepare(page, context, baseURL, 390, 'light');
		await page.setViewportSize({ width: 390, height: 640 });
		await navigateToFeature(page, CALENDAR);
		await dismissOnboarding(page);
		await pickCalendarDay(page, new Date(noonIn(1)).toISOString(), 'en-GB');
		await page.getByRole('button', { name: 'Flat meeting' }).first().click();
		const edit = page.getByRole('dialog');
		await edit.getByRole('button', { name: 'Edit', exact: true }).click();
		await edit.getByLabel('Date', { exact: true }).fill('2030-01-10');
		await edit.getByLabel('Time', { exact: true }).fill('10:00');
		await edit.getByLabel('End', { exact: true }).fill('09:00');
		await edit.getByRole('button', { name: 'Save', exact: true }).click();
		await expect(edit.getByText('The end time is before the start time.')).toBeInViewport();
	});

	test('a failed save names the event in English', async ({ page, context, baseURL }) => {
		await prepare(page, context, baseURL, 390, 'light');
		await page.route(`**${BASE}/events*`, (route) =>
			route.request().method() === 'POST'
				? route.fulfill({ status: 500, json: { error: 'unexpected_error' } })
				: route.fallback(),
		);
		await navigateToFeature(page, CALENDAR);
		await dismissOnboarding(page);
		await page.getByRole('button', { name: 'Add event' }).click();
		const drawer = page.getByRole('dialog');
		await drawer.getByLabel('Title', { exact: true }).fill('Plant swap');
		await drawer.getByRole('button', { name: 'Save event' }).click();
		await expect(
			drawer.getByText('The event could not be saved: Try again in a moment.'),
		).toBeVisible();
		await expectNoGermanChrome(page);
	});

	test('a failed load and an empty day are English', async ({ page, context, baseURL }) => {
		await prepare(page, context, baseURL, 390, 'light', []);
		await page.route(`**${BASE}/chores*`, (route) => route.fulfill({ json: { chores: [] } }));
		await navigateToFeature(page, CALENDAR);
		await dismissOnboarding(page);
		await expect(page.getByText('Nothing planned.', { exact: true })).toBeVisible();
		await expectNoGermanChrome(page);

		await page.route(`**${BASE}/events*`, (route) =>
			route.fulfill({ status: 500, json: { error: 'unexpected_error' } }),
		);
		await page.reload();
		await dismissOnboarding(page);
		await expect(page.getByText('Events could not be loaded.').first()).toBeVisible();
		await expect(page.getByRole('button', { name: 'Reload calendar' })).toBeVisible();
		await expectNoGermanChrome(page);
	});

	test('an active feed, its guide and the renew and revoke dialogs are English', async ({
		page,
		context,
		baseURL,
	}) => {
		await prepare(page, context, baseURL, 390, 'light');
		const stamp = new Date().toISOString();
		const subscription = {
			feedUrl: 'https://example.com/feed/abc.ics',
			createdAt: stamp,
			updatedAt: stamp,
		};
		await page.route(`**${BASE}/calendar-subscription*`, (route) => {
			const method = route.request().method();
			if (method === 'DELETE') return route.fulfill({ json: { ok: true } });
			return route.fulfill({ json: { subscription } });
		});
		await navigateToFeature(page, CALENDAR);
		await dismissOnboarding(page);

		await page.getByText('Subscribe to calendar').click();
		await expect(page.getByText('Your personal link')).toBeVisible();
		await expect(page.getByRole('link', { name: 'Subscribe in calendar app' })).toBeVisible();
		await expect(page.getByRole('link', { name: 'Open link' })).toBeVisible();
		await page.getByRole('button', { name: 'Copy', exact: true }).click();
		await expect(page.getByRole('button', { name: /^(Copied|Copy)$/ })).toBeVisible();
		await page.getByText('How to add it by hand').click();
		await expect(page.getByText('iPhone and iPad', { exact: true })).toBeVisible();
		await expect(page.getByText('Google Calendar', { exact: true })).toBeVisible();
		await expect(page.getByText(/^Only flat events are included\./)).toBeAttached();
		await expectNoGermanChrome(page);
		await expectNoSidewaysScroll(page, 390);

		await page.getByRole('button', { name: 'Renew link' }).click();
		const renew = page.getByRole('dialog', { name: 'Renew link?' });
		await expect(renew).toBeVisible();
		await expect(renew.getByText(/^The current link stops working straight away\./)).toBeVisible();
		await expectNoGermanChrome(page);
		await renew.getByRole('button', { name: 'Cancel' }).click();

		await page.getByRole('button', { name: 'End subscription' }).click();
		const revoke = page.getByRole('dialog', { name: 'End subscription?' });
		await expect(revoke).toBeVisible();
		await expectNoGermanChrome(page);
		await revoke.getByRole('button', { name: 'End', exact: true }).click();
		await expect(page.getByText('Subscription ended.')).toBeVisible();
		await expect(page.getByRole('button', { name: 'Create link' })).toBeVisible();
		await expectNoGermanChrome(page);
	});

	test('deleting a single date of a series is English', async ({ page, context, baseURL }) => {
		await prepare(page, context, baseURL, 390, 'light');
		await navigateToFeature(page, CALENDAR);
		await dismissOnboarding(page);

		await pickCalendarDay(page, new Date(noonIn(1)).toISOString(), 'en-GB');
		await page.getByRole('button', { name: 'Flat meeting' }).first().click();
		await page.getByRole('dialog').getByRole('button', { name: 'More actions' }).click();
		await page.getByRole('menuitem', { name: 'Delete this date only' }).click();
		const confirm = page.getByRole('alertdialog');
		await expect(confirm.getByText('Delete this date?')).toBeVisible();
		await expect(
			confirm.getByText(
				'Only this date of “Flat meeting” is deleted. The other dates in the series stay.',
			),
		).toBeVisible();
		await expectNoGermanChrome(page);
		await expectNoSidewaysScroll(page, 390);
	});

	test.describe('on a device outside Berlin time', () => {
		test.use({ timezoneId: 'America/New_York' });

		test('the time zone notice is English', async ({ page, context, baseURL }) => {
			await prepare(page, context, baseURL, 390, 'light');
			await navigateToFeature(page, CALENDAR);
			await dismissOnboarding(page);
			await expect(
				page.getByText(
					'This device uses the time zone America/New_York. Times appear in that zone, while repeating events and reminders follow Berlin time.',
				),
			).toBeVisible();
			await expectNoGermanChrome(page);
			await expectNoSidewaysScroll(page, 390);
		});
	});
});
