// English cleaning rota: groups, rows, sheets, dialogs, forms, fairness, toasts and errors.
// Why: Every chores string ships in two languages; a missed one would show German chrome in English.

import { type BrowserContext, expect, type Locator, type Page, test } from '@playwright/test';
import {
	dismissOnboarding,
	FIXTURE_WG,
	mockUnreadCount,
	navigateToFeature,
	openFromCreateMenu,
	setupMember,
	skipUnlessFixtures,
} from './support/helpers';
import { expectNoGermanChrome, expectNoHorizontalOverflow, setEnglishLocale } from './support/i18n';

const BASE = `/api/wg/${FIXTURE_WG.shareCode}`;
const CHORES = `/wg/${FIXTURE_WG.shareCode}/chores`;
const WIDTHS = [320, 390] as const;
const SCHEMES = ['light', 'dark'] as const;
const DAY_MS = 24 * 60 * 60 * 1000;

function chore(id: string, title: string, offsetDays: number, assignedMemberId: string | null) {
	return {
		id,
		title,
		intervalDays: 7,
		recurrenceType: 'days',
		nextDueAt: new Date(Date.now() + offsetDays * DAY_MS).toISOString(),
		assignedMemberId,
		lastCompletedAt: new Date(Date.now() - DAY_MS).toISOString(),
		lastCompletedByName: 'Anna',
		openGapCountForAssignee: 0,
		updatedAt: '2026-10-01T08:00:00.123Z',
	};
}

async function prepare(
	page: Page,
	context: BrowserContext,
	baseURL: string | undefined,
	width: number,
	colorScheme: 'light' | 'dark',
): Promise<void> {
	const viewer = {
		id: FIXTURE_WG.memberId,
		name: FIXTURE_WG.memberName,
		color: null,
		active: true,
	};
	const anna = { id: 'anna', name: 'Anna', color: null, active: true };
	await setEnglishLocale(context, baseURL ?? 'http://localhost:3101');
	await setupMember(page);
	await mockUnreadCount(page, BASE);
	await page.route(`**${BASE}/members`, (route) =>
		route.fulfill({ json: { members: [viewer, anna], viewerIsAdmin: false } }),
	);
	await page.route(`**${BASE}/chores`, (route) =>
		route.fulfill({
			json: {
				chores: [
					chore('mine', 'Clean the bathroom', 0, viewer.id),
					chore('late', 'Take out the rubbish', -3, anna.id),
					chore('own-late', 'Water the plants', -2, viewer.id),
					chore('soon', 'Mop the kitchen', 3, anna.id),
				],
				monthCompletions: { [viewer.id]: 3, anna: 1 },
			},
		}),
	);
	await page.route(`**${BASE}/absences`, (route) =>
		route.fulfill({
			json: {
				absences: [
					{
						id: 'away',
						memberId: anna.id,
						memberName: 'Anna',
						startDate: new Date(Date.now() - DAY_MS).toISOString(),
						endDate: new Date(Date.now() + DAY_MS).toISOString(),
						reason: 'Holiday',
					},
					...[1, 2, 3, 4].map((index) => ({
						id: `later-${index}`,
						memberId: anna.id,
						memberName: 'Anna',
						startDate: new Date(Date.now() + (10 + index * 5) * DAY_MS).toISOString(),
						endDate: new Date(Date.now() + (11 + index * 5) * DAY_MS).toISOString(),
						reason: null,
					})),
				],
			},
		}),
	);
	await page.setViewportSize({ width, height: 780 });
	await page.emulateMedia({ colorScheme });
}

/** A tap on the row opens everything about the chore. */
async function openSheet(page: Page, id: string, title: string): Promise<Locator> {
	await page.locator(`#chore-${id}`).getByRole('button').first().click();
	const sheet = page.getByRole('dialog', { name: title });
	await expect(sheet).toBeVisible();
	return sheet;
}

const weekday = (offsetDays: number) =>
	new Intl.DateTimeFormat('en-GB', { weekday: 'long', timeZone: 'Europe/Berlin' }).format(
		Date.now() + offsetDays * DAY_MS,
	);

async function expectNoSidewaysScroll(page: Page, width: number): Promise<void> {
	if (width === 320) return expectNoHorizontalOverflow(page);
	const widths = await page.evaluate(() => ({
		scroll: document.documentElement.scrollWidth,
		client: document.documentElement.clientWidth,
	}));
	expect(widths.scroll).toBeLessThanOrEqual(widths.client);
}

test.describe('English cleaning rota', () => {
	skipUnlessFixtures();

	for (const width of WIDTHS) {
		for (const scheme of SCHEMES) {
			const where = `${width}px ${scheme}`;

			test(`plan, sheet and dialogs at ${where}`, async ({ page, context, baseURL }) => {
				await prepare(page, context, baseURL, width, scheme);
				await navigateToFeature(page, CHORES);
				await dismissOnboarding(page);

				await expect(page.locator('html')).toHaveAttribute('lang', 'en-GB');
				await expect(page.getByRole('heading', { name: 'Cleaning rota', level: 1 })).toHaveText(
					'Cleaning rota',
				);
				for (const heading of ['Today', 'Still open', 'Coming up', 'Away', /^Done in /]) {
					await expect(page.getByRole('heading', { name: heading, level: 2 })).toBeVisible();
				}
				await expect(page.locator('#chore-mine')).toContainText('You, weekly');
				await expect(page.locator('#chore-late')).toContainText(`Anna away, since ${weekday(-3)}`);
				await expect(page.locator('#chore-soon')).toContainText('Anna, weekly');
				// The day stands once beside everything that happens on it.
				await expect(
					page
						.getByRole('region', { name: 'Coming up' })
						.getByRole('heading', { level: 3, name: new RegExp(`^${weekday(3)}`) }),
				).toBeAttached();
				await expect(
					page.getByRole('button', { name: 'I’ll do it: Take out the rubbish' }),
				).toBeVisible();
				await expect(page.getByRole('button', { name: 'Next week' })).toBeVisible();
				await expect(page.getByRole('button', { name: /^Today, .+, 1 open$/ })).toBeVisible();
				await expect(page.getByText('Anna and 4 more')).toBeVisible();
				await expect(page).toHaveTitle(/Cleaning rota/);
				await expect(page.getByRole('button', { name: 'New', exact: true })).toBeVisible();
				await expectNoGermanChrome(page);
				await expectNoSidewaysScroll(page, width);

				// Sheet and its menu
				const sheet = await openSheet(page, 'late', 'Take out the rubbish');
				for (const label of ['Effort', 'Next up', 'Last done']) {
					await expect(sheet.getByText(label, { exact: true })).toBeVisible();
				}
				for (const label of ['Assigned to:', 'Due:', 'Repeats:']) {
					await expect(sheet.getByText(label, { exact: true })).toBeAttached();
				}
				await expect(sheet.getByText('open for 3 days')).toBeVisible();
				for (const name of ['I’ll do it', 'Skip', 'Mark as done', 'Close']) {
					await expect(sheet.getByRole('button', { name, exact: true })).toBeVisible();
				}
				await expectNoGermanChrome(page);
				await page.getByRole('button', { name: 'More actions: Take out the rubbish' }).click();
				await expect(page.getByRole('menuitem', { name: 'Edit' })).toBeVisible();
				await expectNoGermanChrome(page);
				await page.keyboard.press('Escape');
				await sheet.getByRole('button', { name: 'Close' }).click();
				await expect(sheet).toBeHidden();

				// Catch-up dialog for the own overdue chore
				await page.getByRole('button', { name: 'Done, catch up: Water the plants' }).click();
				await expect(page.getByText('Mark “Water the plants” as done?')).toBeVisible();
				await expect(
					page.getByText('You can undo it right after.', { exact: false }),
				).toBeVisible();
				await expect(
					page.getByRole('button', { name: 'Yes, done: Water the plants' }),
				).toBeVisible();
				await expectNoGermanChrome(page);
				await page.getByRole('button', { name: 'Cancel' }).click();

				// New task form
				await openFromCreateMenu(page, 'Chore', 'New');
				await expect(page.getByRole('heading', { name: 'New cleaning task' })).toBeVisible();
				const rhythm = page.getByLabel('Repeats', { exact: true });
				await expect(rhythm.getByRole('option', { name: 'Every 3 days' })).toHaveCount(1);
				await expect(page.getByLabel('First due', { exact: true })).toBeVisible();
				await expect(page.getByRole('button', { name: 'Save task' })).toBeVisible();
				await expectNoGermanChrome(page);
				await expectNoSidewaysScroll(page, width);
			});
		}
	}

	test('the route error boundary is English', async ({ page, context, baseURL }) => {
		await prepare(page, context, baseURL, 390, 'light');
		// A reply the page cannot parse makes the rota throw while rendering.
		await page.route(`**${BASE}/chores`, (route) =>
			route.fulfill({ json: { chores: 'broken', monthCompletions: 'broken' } }),
		);
		await navigateToFeature(page, CHORES);
		await expect(
			page.getByRole('heading', { name: 'The cleaning rota is not loading right now' }),
		).toBeVisible();
		await expect(page.getByText('Try again in a moment.')).toBeVisible();
		await expect(page.getByRole('button', { name: 'Reload' })).toBeVisible();
		await expectNoGermanChrome(page);
	});

	test('the overdue filter is English', async ({ page, context, baseURL }) => {
		await prepare(page, context, baseURL, 390, 'light');
		await navigateToFeature(page, `${CHORES}?filter=overdue`);
		await dismissOnboarding(page);
		await expect(page.getByRole('heading', { name: 'Overdue', level: 2 })).toBeVisible();
		await expect(page.getByText('Mop the kitchen')).toHaveCount(0);
		await expectNoGermanChrome(page);
		await page.getByRole('button', { name: 'Show all' }).click();
		await expect(page.getByText('Mop the kitchen')).toBeVisible();
	});

	test('the absence form and its messages are English', async ({ page, context, baseURL }) => {
		await prepare(page, context, baseURL, 320, 'dark');
		// Only an admin may remove a flatmate's time away.
		await page.route(`**${BASE}/members`, (route) =>
			route.fulfill({
				json: {
					members: [
						{ id: FIXTURE_WG.memberId, name: FIXTURE_WG.memberName, color: null, active: true },
						{ id: 'anna', name: 'Anna', color: null, active: true },
					],
					viewerIsAdmin: true,
				},
			}),
		);
		await page.route(`**${BASE}/absences`, (route) =>
			route.request().method() === 'POST'
				? route.fulfill({ status: 409, json: { error: 'absence_overlaps_existing' } })
				: route.fallback(),
		);
		await page.route(`**${BASE}/absences/*`, (route) => route.fulfill({ json: {} }));
		await navigateToFeature(page, CHORES);
		await dismissOnboarding(page);

		await page.getByRole('button', { name: 'Time away', exact: true }).click();
		await page.getByRole('button', { name: 'Add time away' }).click();
		for (const label of ['Who is away?', 'From', 'Until']) {
			await expect(page.getByText(label, { exact: true })).toBeVisible();
		}
		await expect(page.getByPlaceholder('Reason (optional), e.g. holiday')).toBeVisible();
		const from = page.getByLabel('From', { exact: true });
		await expect(from).not.toHaveValue('');
		await from.fill('');
		await expect(page.getByText('Pick a day')).toBeVisible();
		await page.getByRole('button', { name: 'Save time away' }).click();
		await expect(page.getByText('Dates missing.')).toBeVisible();
		await expect(from).toBeFocused();
		await from.fill(new Date(Date.now() + 2 * DAY_MS).toISOString().slice(0, 10));
		await page.getByRole('button', { name: 'Save time away' }).click();
		await expect(
			page.getByText(
				'The time away could not be saved: This person already has time away in that period.',
			),
		).toBeVisible();
		await expectNoGermanChrome(page);
		await expectNoSidewaysScroll(page, 320);

		await page.getByRole('button', { name: 'Cancel', exact: true }).click();
		await expect(
			page.getByText('People who are away get no new tasks during that time.'),
		).toBeVisible();
		await expect(page.locator('li[id^="absence-"]')).toHaveCount(5);
		const remove = page.getByRole('button', { name: /^Remove time away for Anna/ }).first();
		await remove.click();
		await expect(
			page.getByRole('button', { name: /^Remove this time away for Anna/ }),
		).toBeVisible();
		await expect(
			page.getByRole('button', { name: 'Cancel removing time away for Anna' }),
		).toBeVisible();
		await expectNoGermanChrome(page);
		await page.getByRole('button', { name: 'Cancel removing time away for Anna' }).click();
		await remove.click();
		await page.getByRole('button', { name: /^Remove this time away for Anna/ }).click();
		await expect(page.getByText('Time away for Anna removed.').first()).toBeVisible();
	});

	test('edit drawer, swap, take over and fairness are English', async ({
		page,
		context,
		baseURL,
	}) => {
		await prepare(page, context, baseURL, 390, 'light');
		await page.route(`**${BASE}/chores/late`, (route) =>
			route.fulfill({ status: 500, json: { error: 'server_error' } }),
		);
		await page.route(`**${BASE}/announcements`, (route) =>
			route.fulfill({ status: 500, json: { error: 'server_error' } }),
		);
		await navigateToFeature(page, CHORES);
		await dismissOnboarding(page);

		await page.getByRole('button', { name: 'I’ll do it: Take out the rubbish' }).click();
		await expect(
			page.getByText('The task could not be taken over', { exact: false }),
		).toBeVisible();

		const own = await openSheet(page, 'mine', 'Clean the bathroom');
		await own.getByRole('button', { name: 'Ask for a swap' }).click();
		await expect(
			page.getByText('The swap request could not be posted', { exact: false }),
		).toBeVisible();

		await openSheet(page, 'late', 'Take out the rubbish');
		await page.getByRole('button', { name: 'More actions: Take out the rubbish' }).click();
		await page.getByRole('menuitem', { name: 'Edit' }).click();
		const form = page.getByRole('dialog', { name: 'Edit task' });
		for (const label of ['Assigned to', 'Repeats', 'Due on', 'If done late', 'Effort']) {
			await expect(form.getByText(label, { exact: true })).toBeVisible();
		}
		await form.getByLabel('Task', { exact: true }).fill('Take out the recycling');
		await form.getByRole('button', { name: 'Save changes' }).click();
		await expect(
			form.getByText('The task could not be edited: Try again in a moment.'),
		).toBeVisible();
		await expectNoGermanChrome(page);
		await form.getByRole('button', { name: 'Close' }).click();
		await expect(form).toBeHidden();

		await page
			.getByRole('region', { name: /^Done in / })
			.getByRole('button')
			.click();
		const share = page.getByRole('dialog', { name: 'Who does what' });
		await expect(share.getByText('A new task is best for Anna')).toBeVisible();
		await expect(share.getByText('Whoever has the least to do is up next.')).toBeVisible();
		await expect(share.getByText('people who are away on the day are skipped')).toBeVisible();
		await expectNoGermanChrome(page);
	});

	test('completing a task says who is up next', async ({ page, context, baseURL }) => {
		await prepare(page, context, baseURL, 390, 'light');
		const confirmed = (id: string, assignedMemberId: string) => ({
			chore: { id, nextDueAt: new Date(Date.now() + 7 * DAY_MS).toISOString(), assignedMemberId },
			completion: {
				id: '11111111-1111-4111-8111-111111111111',
				previous: {
					nextDueAt: new Date().toISOString(),
					assignedMemberId: FIXTURE_WG.memberId,
					anchorAt: new Date().toISOString(),
				},
			},
		});
		const plan = [
			chore('mine', 'Clean the bathroom', 0, FIXTURE_WG.memberId),
			chore('own-late', 'Water the plants', -2, FIXTURE_WG.memberId),
		];
		await page.route(`**${BASE}/chores`, (route) =>
			route.fulfill({ json: { chores: plan, monthCompletions: {} } }),
		);
		await page.route(`**${BASE}/chores/mine/complete`, (route) => {
			const answer = confirmed('mine', 'anna');
			plan[0] = { ...chore('mine', 'Clean the bathroom', 7, 'anna'), ...answer.chore };
			return route.fulfill({ json: answer });
		});
		await page.route(`**${BASE}/chores/own-late/complete`, (route) =>
			route.fulfill({ json: confirmed('own-late', FIXTURE_WG.memberId) }),
		);
		await navigateToFeature(page, CHORES);
		await dismissOnboarding(page);

		await page.getByRole('button', { name: 'Mark as done: Clean the bathroom' }).click();
		// One tap: no dialog, the row names who is up next and offers an undo.
		await expect(page.getByRole('alertdialog')).toHaveCount(0);
		await expect(page.locator('#chore-mine')).toContainText('Clean the bathroom is done');
		await expect(page.locator('#chore-mine')).toContainText('Then Anna, ');
		await expect(page.getByRole('button', { name: 'Undo: Clean the bathroom' })).toBeVisible();

		await page.getByRole('button', { name: 'Done, catch up: Water the plants' }).click();
		await expect(page.getByText('Anna is up next.', { exact: false })).toBeVisible();
		await page.getByRole('button', { name: 'Yes, done: Water the plants' }).click();
		await expect(page.locator('#chore-own-late')).toContainText('Water the plants is done');
		await expect(page.locator('#chore-own-late')).toContainText('Then you, ');
		await expectNoGermanChrome(page);
	});

	test('a failed save of a new task shows an English error', async ({ page, context, baseURL }) => {
		await prepare(page, context, baseURL, 390, 'light');
		await page.route(`**${BASE}/chores`, (route) =>
			route.request().method() === 'POST'
				? route.fulfill({ status: 500, json: { error: 'insert_failed' } })
				: route.fallback(),
		);
		await navigateToFeature(page, CHORES);
		await dismissOnboarding(page);

		await openFromCreateMenu(page, 'Chore', 'New');
		await page.getByLabel('Task', { exact: true }).fill('Water the plants');
		await page.getByRole('button', { name: 'Save task' }).click();
		await expect(
			page.getByText(
				'The cleaning task could not be saved: Check the cleaning rota and try again.',
			),
		).toBeVisible();
		await expectNoGermanChrome(page);
	});

	test('the empty plan is English', async ({ page, context, baseURL }) => {
		await prepare(page, context, baseURL, 390, 'light');
		await page.route(`**${BASE}/chores`, (route) =>
			route.fulfill({ json: { chores: [], monthCompletions: {} } }),
		);
		await page.route(`**${BASE}/absences`, (route) => route.fulfill({ json: { absences: [] } }));
		await navigateToFeature(page, CHORES);
		await dismissOnboarding(page);

		await expect(page.getByText('No tasks yet')).toBeVisible();
		await expect(page.getByRole('button', { name: 'Clean the bathroom' })).toBeVisible();
		await expectNoGermanChrome(page);
	});
});
