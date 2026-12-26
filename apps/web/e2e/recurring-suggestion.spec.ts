// An expense booked month after month is offered as a fixed cost.
// Why: tapping the offer only fills the form, and putting it away keeps it away.

import { expect, test } from '@playwright/test';
import {
	dismissOnboarding,
	FIXTURE_WG,
	navigateToFeature,
	setupMember,
	skipUnlessFixtures,
} from './support/helpers';

skipUnlessFixtures();

const booking = (daysAgo: number) => {
	const at = new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000).toISOString();
	return {
		id: `netflix-${daysAgo}`,
		paidByMemberId: FIXTURE_WG.memberId,
		amountCents: 1299,
		currency: 'EUR',
		description: 'Netflix',
		category: 'leisure',
		imageUrl: null,
		occurredAt: at,
		createdAt: at,
		updatedAt: at,
		splits: [
			{
				id: `share-${daysAgo}`,
				debtorMemberId: FIXTURE_WG.memberId,
				amountCents: 1299,
				settledAt: null,
			},
		],
	};
};

test('a monthly expense fills the new fixed cost and can be put away', async ({ page }) => {
	await setupMember(page);
	let posts = 0;
	await page.route(`**/api/wg/${FIXTURE_WG.shareCode}/expenses`, (route) =>
		route.fulfill({ json: { expenses: [booking(5), booking(35)], payments: [] } }),
	);
	await page.route(`**/api/wg/${FIXTURE_WG.shareCode}/recurring-expenses*`, (route) => {
		if (route.request().method() === 'POST') posts++;
		return route.fulfill({ json: { recurringExpenses: [] } });
	});
	await navigateToFeature(page, `/wg/${FIXTURE_WG.shareCode}/recurring`);
	await dismissOnboarding(page);

	const row = page.getByRole('button', { name: /Netflix.*als Fixkosten anlegen/ });
	await row.click();
	const sheet = page.getByRole('dialog', { name: 'Neue Fixkosten' });
	await expect(sheet.getByLabel('Beschreibung')).toHaveValue('Netflix');
	await expect(sheet.locator('#recurring-amount')).toHaveValue('12,99');
	expect(posts).toBe(0);
	await page.keyboard.press('Escape');
	await expect(sheet).toBeHidden();

	await page.getByRole('button', { name: 'Vorschlag für Netflix ausblenden' }).click();
	await expect(row).toHaveCount(0);
	// The button left with its row: the focus stays in the page.
	expect(await page.evaluate(() => document.activeElement?.tagName)).not.toBe('BODY');
	await page.reload();
	await expect(page.getByRole('button', { name: 'Miete', exact: false }).first()).toBeVisible();
	await expect(row).toHaveCount(0);
});

test('putting the suggestion away does not scroll a long list', async ({ page }) => {
	await page.setViewportSize({ width: 320, height: 700 });
	await setupMember(page);
	const nextDueAt = new Date(Date.now() + 10 * 24 * 60 * 60 * 1000).toISOString();
	const templates = Array.from({ length: 9 }, (_, index) => ({
		id: `fixed-${index}`,
		description: `Vertrag ${index + 1}`,
		category: 'housing',
		amountCents: 1000,
		currency: 'EUR',
		paidByMemberId: FIXTURE_WG.memberId,
		intervalMonths: 1,
		nextDueAt,
		lastCreatedAt: null,
		pausedAt: null,
		splits: [{ debtorMemberId: FIXTURE_WG.memberId, amountCents: 1000 }],
	}));
	await page.route(`**/api/wg/${FIXTURE_WG.shareCode}/expenses`, (route) =>
		route.fulfill({ json: { expenses: [booking(5), booking(35)], payments: [] } }),
	);
	await page.route(`**/api/wg/${FIXTURE_WG.shareCode}/recurring-expenses*`, (route) =>
		route.fulfill({ json: { recurringExpenses: templates } }),
	);
	await navigateToFeature(page, `/wg/${FIXTURE_WG.shareCode}/recurring`);
	await dismissOnboarding(page);

	const dismiss = page.getByRole('button', { name: 'Vorschlag für Netflix ausblenden' });
	await expect(dismiss).toBeVisible();
	expect(
		await page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight),
	).toBeGreaterThan(150);
	await dismiss.click();
	await expect(dismiss).toHaveCount(0);
	// A scroll would only start once the row is gone, and runs smoothly.
	await page.waitForTimeout(800);
	expect(await page.evaluate(() => window.scrollY)).toBe(0);
	expect(await page.evaluate(() => document.activeElement?.tagName)).not.toBe('BODY');
});

test.describe('without the chunk of the suggestion', () => {
	// The request has to reach the route below, not the service worker.
	test.use({ serviceWorkers: 'block' });

	test('the page stays and only the row is missing', async ({ page }) => {
		await setupMember(page);
		let aborted = 0;
		await page.route('**/_next/static/**/*.js', async (route) => {
			const response = await route.fetch();
			// The storage key only occurs in the module of the row.
			if (!(await response.text()).includes('manawg:recurring-suggestion:'))
				return route.fulfill({ response });
			aborted++;
			return route.abort();
		});
		await page.route(`**/api/wg/${FIXTURE_WG.shareCode}/expenses`, (route) =>
			route.fulfill({ json: { expenses: [booking(5), booking(35)], payments: [] } }),
		);
		await page.route(`**/api/wg/${FIXTURE_WG.shareCode}/recurring-expenses*`, (route) =>
			route.fulfill({ json: { recurringExpenses: [] } }),
		);
		await navigateToFeature(page, `/wg/${FIXTURE_WG.shareCode}/recurring`);
		await dismissOnboarding(page);

		await expect.poll(() => aborted).toBeGreaterThan(0);
		// The chunk is retried before the import rejects, so the error boundary would take a while.
		await page.waitForTimeout(4000);
		await expect(page.getByRole('button', { name: 'Miete', exact: false }).first()).toBeVisible();
		await expect(page.getByRole('button', { name: /Netflix.*als Fixkosten anlegen/ })).toHaveCount(
			0,
		);
	});
});
