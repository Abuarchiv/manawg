// English data export: the summary labels, the CSV download and the locale the request carries.
// Why: The CSV follows the downloader's locale, so the request must carry the language cookie.

import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';
import {
	dismissOnboarding,
	FIXTURE_WG,
	navigateToFeature,
	setupMember,
	skipUnlessFixtures,
} from './support/helpers';
import { expectNoGermanChrome, expectNoHorizontalOverflow, setEnglishLocale } from './support/i18n';

const SECTION_LABELS = [
	'Members',
	'Expenses',
	'Cash payments',
	'Fixed costs',
	'Shopping',
	'Cleaning rota',
	'Completed cleaning tasks',
	'Supplies',
	'Time away',
	'Noticeboard',
	'Noticeboard replies',
	'Events',
	'Chat',
	'Flat changes',
];

test.describe('data export in English', () => {
	skipUnlessFixtures();

	for (const colorScheme of ['light', 'dark'] as const) {
		for (const width of [320, 390]) {
			test(`summary and CSV download at ${width}px (${colorScheme})`, async ({
				context,
				page,
				baseURL,
			}) => {
				test.setTimeout(120_000);
				await setEnglishLocale(context, baseURL ?? 'http://localhost:3101');
				await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
				await page.setViewportSize({ width, height: 780 });
				await setupMember(page);
				await navigateToFeature(page, `/wg/${FIXTURE_WG.shareCode}/settings#data`);
				await dismissOnboarding(page);

				await expect(page.locator('html')).toHaveAttribute('lang', 'en-GB');
				await expect(page.getByText('Data export', { exact: true }).first()).toBeVisible({
					timeout: 60_000,
				});
				const tiles = page.getByRole('region', { name: 'Single areas as CSV' }).getByRole('button');
				await expect(tiles).toHaveCount(SECTION_LABELS.length);
				for (const [index, label] of SECTION_LABELS.entries())
					await expect(tiles.nth(index)).toHaveAccessibleName(`Export CSV: ${label}`);
				await expect(
					page.getByRole('button', { name: 'Download everything: flat data as a JSON file' }),
				).toBeVisible();

				const csvRequest = page.waitForRequest((request) =>
					request.url().includes('format=csv&section=expenses'),
				);
				const download = page.waitForEvent('download');
				await page.getByRole('button', { name: 'Export CSV: Expenses' }).click();
				const request = await csvRequest;
				expect((await request.allHeaders()).cookie).toContain('manawg_locale=en');
				expect((await download).suggestedFilename()).toBe(`${FIXTURE_WG.shareCode}-expenses.csv`);
				await expect(
					page.getByText(
						'Expenses: download started. You will find the CSV file in your downloads.',
					),
				).toBeVisible();

				const membersDownload = page.waitForEvent('download');
				await page.getByRole('button', { name: 'Export CSV: Members' }).click();
				const membersFile = await (await membersDownload).path();
				const header = (await readFile(membersFile, 'utf8')).split('\n')[0] ?? '';
				expect(header).toContain(',');
				expect(header).not.toContain(';');

				await expectNoGermanChrome(page);
				if (width === 320) await expectNoHorizontalOverflow(page);
			});
		}
	}
});
