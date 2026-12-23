// Expense form: everyone who shares an equal split stays a visible, tappable face.
// Why: A collapsed picker leaves nobody deselectable once an amount is entered.

import { expect, test } from '@playwright/test';
import {
	dismissOnboarding,
	FIXTURE_WG,
	mockUnreadCount,
	navigateToFeature,
	setupMember,
	skipUnlessFixtures,
} from './support/helpers';

test.describe('equal split participants', () => {
	skipUnlessFixtures();

	for (const offline of [false, true]) {
		test(`keeps participant checkboxes usable ${offline ? 'offline before first opening' : 'after an amount is entered'}`, async ({
			page,
			context,
		}) => {
			const { shareCode } = FIXTURE_WG;
			const members = [
				{ id: FIXTURE_WG.memberId, name: 'Alexandra', color: null, active: true },
				{ id: FIXTURE_WG.id, name: 'Maximilian', color: null, active: true },
			];
			await setupMember(page);
			await page.route(`**/api/wg/${shareCode}/members`, (route) =>
				route.fulfill({ json: { members, viewerIsAdmin: false } }),
			);
			await page.route(`**/api/wg/${shareCode}/expenses`, (route) =>
				route.fulfill({ json: { expenses: [], payments: [] } }),
			);
			await page.route(`**/api/wg/${shareCode}/recurring-expenses`, (route) =>
				route.fulfill({ json: { recurringExpenses: [] } }),
			);
			await page.route(`**/api/wg/${shareCode}/dashboard`, (route) =>
				route.fulfill({ json: { openShoppingCount: 0, dueChores: [], dueRecurringExpenses: [] } }),
			);
			await mockUnreadCount(page, `/api/wg/${shareCode}`);

			await navigateToFeature(page, `/wg/${shareCode}/expenses`);
			await dismissOnboarding(page);
			if (offline) {
				await page.waitForLoadState('networkidle');
				await context.setOffline(true);
			}
			await page.getByRole('button', { name: 'Ausgabe hinzufügen' }).first().click();
			const dialog = page.getByRole('dialog');
			await dialog.getByLabel('Betrag', { exact: true }).fill('12,50');
			await expect(dialog.getByText('Dein Anteil').locator('xpath=..')).toContainText('6,25');

			const people = dialog.getByRole('group', { name: 'Beteiligte Personen' });
			// Every face carries what that person really pays.
			await expect(people.getByText(/^6,25\s€$/)).toHaveCount(2);
			for (const name of ['Du', 'Maximilian']) {
				const checkbox = people.getByRole('checkbox', { name, exact: true });
				await expect(checkbox).toBeVisible();
				await expect(checkbox).toBeChecked();
				const box = await checkbox.boundingBox();
				expect(box?.width).toBeGreaterThanOrEqual(44);
				expect(box?.height).toBeGreaterThanOrEqual(44);
			}
			// The check at the face shows the state; the box itself is invisible.
			const participant = people.getByRole('checkbox', { name: 'Maximilian', exact: true });
			const mark = participant.locator('xpath=..').locator('svg.lucide-check').locator('xpath=..');
			await expect(mark).toHaveCSS('opacity', '1');
			await participant.click();
			await expect(participant).not.toBeChecked();
			await expect(mark).toHaveCSS('opacity', '0');
			// Somebody has to carry the cost: the last person cannot be taken out.
			await expect(people.getByRole('checkbox', { name: 'Du', exact: true })).toBeDisabled();
			await participant.click();
			await expect(participant).toBeChecked();
			await expect(mark).toHaveCSS('opacity', '1');
		});
	}
});
