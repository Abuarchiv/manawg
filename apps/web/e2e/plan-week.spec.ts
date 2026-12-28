// The week above the plan and the month calendar lead to the chores they show.
// Why: The arrow turned only the days while the list below kept the old week, and a chore in the month
// calendar led to the plan without opening it.

import { expect, type Page, test } from '@playwright/test';
import {
	dismissOnboarding,
	FIXTURE_WG,
	navigateToFeature,
	setupMember,
	skipUnlessFixtures,
} from './support/helpers';

const BASE = `/wg/${FIXTURE_WG.shareCode}`;

const chore = (id: string, title: string, nextDueAt: string) => ({
	id,
	title,
	intervalDays: 28,
	recurrenceType: 'days',
	nextDueAt,
	assignedMemberId: FIXTURE_WG.memberId,
	lastCompletedAt: null,
	lastCompletedByName: null,
	openGapCountForAssignee: 0,
});

async function openPage(page: Page, path: string) {
	await page.clock.install({ time: new Date('2026-10-14T10:00:00.000Z') });
	await setupMember(page);
	await page.route(new RegExp(`/api${BASE}/events\\?`), (route) =>
		route.fulfill({ json: { events: [] } }),
	);
	await page.route(`**/api${BASE}/chores*`, (route) =>
		route.fulfill({
			json: {
				chores: [
					chore('chore-bath', 'Bad putzen', '2026-10-15T10:00:00.000Z'),
					chore('chore-oven', 'Backofen reinigen', '2026-10-21T10:00:00.000Z'),
				],
				monthCompletions: {},
			},
		}),
	);
	await navigateToFeature(page, `${BASE}${path}`);
	await dismissOnboarding(page);
}

test.describe('plan week', () => {
	skipUnlessFixtures();
	test.use({ timezoneId: 'Europe/Berlin' });

	test('the arrow to the next week also shows the chores of that week', async ({ page }) => {
		await openPage(page, '/chores');
		await expect(page.getByText('Bad putzen').first()).toBeVisible();

		await page.getByRole('button', { name: 'Nächste Woche' }).click();
		const week = page.getByRole('region', { name: '19. bis 25. Okt.' });
		await expect(week.getByText('Backofen reinigen')).toBeVisible();
		await expect(page.getByText('Bad putzen')).toHaveCount(0);

		await week.getByRole('button', { name: 'Alle anzeigen' }).click();
		await expect(page.getByText('Bad putzen').first()).toBeVisible();
	});

	test('a chore in the month calendar opens its sheet', async ({ page }) => {
		await openPage(page, '/calendar');
		await page.locator('[data-day-cell][aria-label*="21. Oktober"]').click();
		await page.getByRole('link', { name: /Backofen reinigen/ }).click();
		await expect(page.getByRole('dialog', { name: 'Backofen reinigen' })).toBeVisible();
		await expect(page).toHaveURL(/\/chores$/);
	});
});
