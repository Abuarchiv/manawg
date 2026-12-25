// Bottom navigation: keyboard focus stays visible on the active tab.
// Why: The active tab has a fill of its own, so its focus ring must still be drawn on top.

import { expect, test } from '@playwright/test';
import type { DashboardData } from '../src/composition/dashboard-data';
import {
	dismissOnboarding,
	FIXTURE_WG,
	mockUnreadCount,
	navigateToFeature,
	setupMember,
	skipUnlessFixtures,
} from './support/helpers';

test.describe('bottom navigation focus', () => {
	skipUnlessFixtures();

	test('draws a focus ring on the active tab', async ({ page }) => {
		const { shareCode } = FIXTURE_WG;
		const dashboard: DashboardData = {
			generatedAt: new Date().toISOString(),
			balances: [],
			spendByDay: [],
			totalSpendByCurrency: {},
			weekSpendByCurrency: {},
			monthSpendByCurrency: {},
			openShoppingCount: 0,
			openShoppingTop: [],
			dueChores: [
				{
					id: 'focus-fixture',
					title: 'Focus fixture chore',
					assignedMemberId: FIXTURE_WG.memberId,
					assignedMemberName: FIXTURE_WG.memberName,
					assignedColor: null,
					nextDueAt: new Date().toISOString(),
					overdue: false,
				},
			],
			activity: [],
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
		await setupMember(page);
		await page.route(`**/api/wg/${shareCode}/dashboard`, (route) =>
			route.fulfill({ json: dashboard }),
		);
		await mockUnreadCount(page, `/api/wg/${shareCode}`);

		const dashboardResponse = page.waitForResponse((response) =>
			response.url().endsWith(`/api/wg/${shareCode}/dashboard`),
		);
		await navigateToFeature(page, `/wg/${shareCode}`);
		await dismissOnboarding(page);
		await dashboardResponse;
		await expect(page.getByText('Focus fixture chore', { exact: true })).toBeVisible();
		const activeTab = page.locator('[data-bottom-nav-item][aria-current]').first();
		const shadow = () => activeTab.evaluate((tab) => getComputedStyle(tab).boxShadow);
		const resting = await shadow();
		await page.keyboard.press('Tab');
		await activeTab.focus();
		await expect(activeTab).toBeFocused();
		await expect.poll(shadow).not.toBe(resting);
	});
});
