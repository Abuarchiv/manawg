// Activity page: "Ältere Einträge laden" raises the limit.
// Why: the larger page lives under a new cache key; the rows shown so far must not vanish meanwhile,
// and only an answer may say that the feed begins here.

import { expect, test } from '@playwright/test';
import {
	FIXTURE_WG,
	mockUnreadCount,
	navigateToFeature,
	setupMember,
	skipUnlessFixtures,
} from './support/helpers';

function entries(count: number) {
	return Array.from({ length: count }, (_, index) => ({
		id: `act-${index}`,
		kind: 'shopping',
		timestamp: new Date(Date.UTC(2026, 9, 20, 12, 0) - index * 60_000).toISOString(),
		memberId: FIXTURE_WG.memberId,
		memberName: FIXTURE_WG.memberName,
		text: `Eintrag ${index}`,
		completed: true,
	}));
}

test.describe('activity feed', () => {
	skipUnlessFixtures();

	test('older entries load while the shown ones stay visible', async ({ page }) => {
		const base = `/api/wg/${FIXTURE_WG.shareCode}`;
		const limits: number[] = [];
		let releaseLarger: (() => void) | undefined;
		const largerMayAnswer = new Promise<void>((resolve) => {
			releaseLarger = resolve;
		});
		await setupMember(page);
		await mockUnreadCount(page, base);
		await page.route(`**${base}/activity?*`, async (route) => {
			const limit = Number(new URL(route.request().url()).searchParams.get('limit'));
			limits.push(limit);
			if (limit > 80) await largerMayAnswer;
			await route.fulfill({ json: { items: entries(limit > 80 ? 100 : 80), reminders: [] } });
		});

		await navigateToFeature(page, `/wg/${FIXTURE_WG.shareCode}/activity`);
		await expect(page.getByText('Du Eintrag 0', { exact: true })).toBeVisible();

		await page.getByRole('button', { name: 'Ältere Einträge laden' }).click();
		await expect.poll(() => limits.includes(160)).toBe(true);
		await expect(page.getByText('Du Eintrag 0', { exact: true })).toBeVisible();
		await expect(page.getByRole('button', { name: 'Lädt…' })).toBeVisible();
		await expect(page.getByText('Hier beginnt euer Verlauf.')).toHaveCount(0);

		releaseLarger?.();
		await expect(page.getByText('Du Eintrag 99', { exact: true })).toBeVisible();
		await expect(page.getByText('Hier beginnt euer Verlauf.')).toBeVisible();
	});

	test('older entries that fail to load can be asked for again', async ({ page }) => {
		const base = `/api/wg/${FIXTURE_WG.shareCode}`;
		let broken = true;
		await setupMember(page);
		await mockUnreadCount(page, base);
		await page.route(`**${base}/activity?*`, async (route) => {
			const limit = Number(new URL(route.request().url()).searchParams.get('limit'));
			if (limit > 80 && broken) await route.fulfill({ status: 500, json: { error: 'x' } });
			else await route.fulfill({ json: { items: entries(limit > 80 ? 100 : 80), reminders: [] } });
		});

		await navigateToFeature(page, `/wg/${FIXTURE_WG.shareCode}/activity`);
		await page.getByRole('button', { name: 'Ältere Einträge laden' }).click();
		await expect(page.getByText('Ältere Einträge konnten nicht geladen werden.')).toBeVisible();
		await expect(page.getByText('Du Eintrag 0', { exact: true })).toBeVisible();
		await expect(page.getByText('Hier beginnt euer Verlauf.')).toHaveCount(0);

		broken = false;
		await page.getByRole('button', { name: 'Erneut versuchen' }).click();
		await expect(page.getByText('Du Eintrag 99', { exact: true })).toBeVisible();
	});

	test('the filter hint stays when the 320-entry cap is reached', async ({ page }) => {
		const base = `/api/wg/${FIXTURE_WG.shareCode}`;
		await setupMember(page);
		await mockUnreadCount(page, base);
		await page.route(`**${base}/activity?*`, async (route) => {
			const limit = Number(new URL(route.request().url()).searchParams.get('limit'));
			await route.fulfill({ json: { items: entries(limit), reminders: [] } });
		});

		await navigateToFeature(page, `/wg/${FIXTURE_WG.shareCode}/activity`);
		const loadOlder = page.getByRole('button', { name: 'Ältere Einträge laden' });
		for (const next of [160, 240, 320]) {
			await loadOlder.click();
			await expect(page.getByText(`Du Eintrag ${next - 1}`, { exact: true })).toBeAttached();
		}
		await expect(loadOlder).toHaveCount(0);

		await page.getByRole('searchbox').fill('zzz-kein-treffer');
		await expect(page.getByText('Durchsucht: alles seit dem 20. Oktober')).toBeVisible();
	});
});
