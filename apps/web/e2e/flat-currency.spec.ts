// The currency of a flat: the admin changes it in the settings, and a new expense is entered in it.
// Why: a wrong default or a wrong number of decimals books a wrong amount.

import { expect, test } from '@playwright/test';
import { E2E_YEN_WG } from '../src/fixtures/data';
import {
	dismissOnboarding,
	FIXTURE_WG,
	navigateToFeature,
	setupMember,
	skipUnlessFixtures,
	waitForHydration,
} from './support/helpers';

skipUnlessFixtures();

test('the admin changes the currency in the settings', async ({ page }) => {
	await setupMember(page);
	await page.route(`**/api/wg/${FIXTURE_WG.shareCode}/members`, (route) =>
		route.fulfill({
			json: {
				members: [{ id: FIXTURE_WG.memberId, name: FIXTURE_WG.memberName, active: true }],
				viewerIsAdmin: true,
			},
		}),
	);
	await page.route(`**/api/wg/${FIXTURE_WG.shareCode}`, (route) =>
		route.request().method() === 'PATCH' ? route.fulfill({ json: { wg: {} } }) : route.fallback(),
	);
	await navigateToFeature(page, `/wg/${FIXTURE_WG.shareCode}/settings`);
	await dismissOnboarding(page);

	const currency = page.locator('#flat-currency');
	await expect(currency).toHaveValue('EUR');
	const saved = page.waitForRequest((request) => request.method() === 'PATCH');
	await currency.selectOption('CHF');
	expect((await saved).postDataJSON()).toEqual({ currency: 'CHF' });
	await expect(currency).toHaveValue('CHF');
});

test('a flat without decimals books whole amounts', async ({ page }) => {
	await setupMember(page);
	await navigateToFeature(page, `/wg/${E2E_YEN_WG.shareCode}/expenses?new=1`);
	await dismissOnboarding(page);
	await waitForHydration(page, '#expense-amount');

	const amount = page.locator('#expense-amount');
	// Both marks group thousands here; a swallowed zero would leave a valid, wrong amount.
	await amount.pressSequentially('150,000');
	await expect(amount).toHaveValue('150,000');
	await page.locator('#expense-description').fill('Ramen');
	const booked = page.waitForRequest(
		(request) => request.method() === 'POST' && request.url().endsWith('/expenses'),
	);
	await page.locator('#expense-description').press('Enter');
	expect((await booked).postDataJSON()).toMatchObject({ amountCents: 150_000, currency: 'JPY' });
});
