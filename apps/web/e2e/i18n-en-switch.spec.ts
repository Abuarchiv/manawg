// Language switch in the entry footer and the settings profile.
// Why: The device language is the default; a choice must persist across reloads, reach the account
// when signed in, go back to the device language via System, and stay usable at 320px.

import { expect, type Page, test } from '@playwright/test';
import { DEFAULT_LOCALE, LANGUAGES, LOCALES } from '../src/shared/i18n/locale';
import {
	dismissOnboarding,
	FIXTURE_WG,
	navigateToFeature,
	setupMember,
	skipUnlessFixtures,
} from './support/helpers';
import {
	expectNoHorizontalOverflow,
	languageSelect,
	setEnglishLocale,
	setLocale,
} from './support/i18n';

const SKIP_LINK = 'a.skip-link';

const localeCookie = async (page: Page) =>
	(await page.context().cookies()).find((c) => c.name === 'manawg_locale')?.value;
const accountPatch = (page: Page, locale: string) =>
	page.waitForRequest(
		(req) =>
			req.url().endsWith('/api/account') &&
			req.method() === 'PATCH' &&
			req.postDataJSON()?.locale === locale,
	);

test.describe('language switch in the entry footer', () => {
	test('English persists across reloads and German switches back', async ({ page }) => {
		await page.goto('/login');
		await expect(page.locator('html')).toHaveAttribute('lang', 'de');
		await expect(languageSelect(page)).toHaveValue('de');
		// The footer offers every language; System is left to the settings.
		await expect(languageSelect(page).locator('option')).toHaveCount(LOCALES.length);

		await languageSelect(page).selectOption('en');
		await expect(page.locator('html')).toHaveAttribute('lang', 'en-GB');
		await expect(page.locator(SKIP_LINK)).toHaveText('Skip to main content');
		expect(await localeCookie(page)).toBe('en');

		await page.reload();
		await expect(page.locator('html')).toHaveAttribute('lang', 'en-GB');
		await expect(languageSelect(page)).toHaveValue('en');

		await languageSelect(page).selectOption('de');
		await expect(page.locator('html')).toHaveAttribute('lang', 'de');
		expect(await localeCookie(page)).toBe('de');
	});

	for (const locale of LOCALES.filter((entry) => entry !== DEFAULT_LOCALE)) {
		test(`${locale} can be chosen and persists across reloads`, async ({ page }) => {
			const { html } = LANGUAGES[locale];
			await page.goto('/login');
			await languageSelect(page).selectOption(locale);
			await expect(page.locator('html')).toHaveAttribute('lang', html);
			expect(await localeCookie(page)).toBe(locale);

			await page.reload();
			await expect(page.locator('html')).toHaveAttribute('lang', html);
			await expect(languageSelect(page)).toHaveValue(locale);
		});
	}

	test('the cookie decides even when the account request fails', async ({ page }) => {
		await page.route('**/api/account', (route) => route.abort());
		await page.goto('/login');
		await languageSelect(page).selectOption('en');
		await expect(page.locator('html')).toHaveAttribute('lang', 'en-GB');
	});

	test('the switch is disabled offline', async ({ context, page }) => {
		await page.goto('/login');
		await expect(languageSelect(page)).toBeVisible();
		await context.setOffline(true);
		await expect(languageSelect(page)).toBeDisabled();
		await context.setOffline(false);
		await expect(languageSelect(page)).toBeEnabled();
	});

	for (const width of [320, 390]) {
		for (const colorScheme of ['light', 'dark'] as const) {
			test(`fits ${width}px in ${colorScheme} mode`, async ({ browser, baseURL }) => {
				const context = await browser.newContext({
					viewport: { width, height: 780 },
					colorScheme,
					locale: 'de-DE',
					timezoneId: 'Europe/Berlin',
				});
				await setEnglishLocale(context, baseURL ?? 'http://localhost:3101');
				const page = await context.newPage();
				await page.goto('/login');
				await expect(page.locator('html')).toHaveAttribute('lang', 'en-GB');
				await expect(languageSelect(page)).toBeVisible();
				await expectNoHorizontalOverflow(page);
				await context.close();
			});
		}
	}
});

test.describe('browser language without a cookie', () => {
	test.describe('de-DE', () => {
		test.use({ locale: 'de-DE' });
		test('stays German', async ({ page }) => {
			await page.goto('/login');
			await expect(page.locator('html')).toHaveAttribute('lang', 'de');
		});
	});

	test.describe('en-GB', () => {
		test.use({ locale: 'en-GB' });
		test('renders English', async ({ page }) => {
			await page.goto('/login');
			await expect(page.locator('html')).toHaveAttribute('lang', 'en-GB');
			await expect(page.locator(SKIP_LINK)).toHaveText('Skip to main content');
		});
	});

	test.describe('es-ES', () => {
		test.use({ locale: 'es-ES' });
		test('renders Spanish', async ({ page }) => {
			await page.goto('/login');
			await expect(page.locator('html')).toHaveAttribute('lang', 'es-ES');
		});
	});

	test.describe('sv-SE, a language without a translation', () => {
		test.use({ locale: 'sv-SE' });
		test('falls back to English', async ({ page }) => {
			await page.goto('/login');
			await expect(page.locator('html')).toHaveAttribute('lang', 'en-GB');
		});
	});
});

test.describe('language switch in the settings profile', () => {
	skipUnlessFixtures();

	test('signed in, the choice is sent to the account and persists', async ({ page }) => {
		test.setTimeout(120_000);
		await setupMember(page);
		await navigateToFeature(page, `/wg/${FIXTURE_WG.shareCode}/settings`);
		await dismissOnboarding(page);
		await expect(languageSelect(page)).toBeVisible({ timeout: 60_000 });

		const request = accountPatch(page, 'en');
		await languageSelect(page).selectOption('en');
		await request;
		await expect(page.locator('html')).toHaveAttribute('lang', 'en-GB');

		await page.reload();
		await expect(page.locator('html')).toHaveAttribute('lang', 'en-GB');
		await expect(languageSelect(page)).toHaveValue('en');
	});

	test('System drops the choice and follows the device language again', async ({
		browser,
		baseURL,
	}) => {
		test.setTimeout(120_000);
		const context = await browser.newContext({ locale: 'de-DE', timezoneId: 'Europe/Berlin' });
		await setEnglishLocale(context, baseURL ?? 'http://localhost:3101');
		const page = await context.newPage();
		await setupMember(page);
		await navigateToFeature(page, `/wg/${FIXTURE_WG.shareCode}/settings`);
		await dismissOnboarding(page);
		await expect(languageSelect(page)).toHaveValue('en', { timeout: 60_000 });

		const request = accountPatch(page, 'de');
		await languageSelect(page).selectOption('system');
		await request;
		await expect(page.locator('html')).toHaveAttribute('lang', 'de');
		expect(await localeCookie(page)).toBeUndefined();
		await expect(languageSelect(page)).toHaveValue('system');
		await context.close();
	});

	test.describe('signed in without a choice', () => {
		test.use({ locale: 'en-GB' });
		test('the account takes the device language for push and mail', async ({ page }) => {
			test.setTimeout(120_000);
			await setupMember(page);
			const request = accountPatch(page, 'en');
			await navigateToFeature(page, `/wg/${FIXTURE_WG.shareCode}`);
			await request;
			await expect(page.locator('html')).toHaveAttribute('lang', 'en-GB');
		});
	});

	for (const locale of LOCALES.filter((entry) => entry !== 'de' && entry !== 'en')) {
		test(`settings fit 320px in ${locale}`, async ({ browser, baseURL }) => {
			test.setTimeout(120_000);
			const context = await browser.newContext({
				viewport: { width: 320, height: 780 },
				locale: 'de-DE',
				timezoneId: 'Europe/Berlin',
			});
			await setLocale(context, baseURL ?? 'http://localhost:3101', locale);
			const page = await context.newPage();
			await setupMember(page);
			await navigateToFeature(page, `/wg/${FIXTURE_WG.shareCode}/settings`);
			await dismissOnboarding(page);
			await expect(page.locator('html')).toHaveAttribute('lang', LANGUAGES[locale].html);
			await expect(languageSelect(page)).toBeVisible({ timeout: 60_000 });
			await expectNoHorizontalOverflow(page);
			await context.close();
		});
	}

	for (const width of [320, 390]) {
		for (const colorScheme of ['light', 'dark'] as const) {
			test(`settings fit ${width}px in ${colorScheme} mode`, async ({ browser, baseURL }) => {
				test.setTimeout(120_000);
				const context = await browser.newContext({
					viewport: { width, height: 780 },
					colorScheme,
					locale: 'de-DE',
					timezoneId: 'Europe/Berlin',
				});
				await setEnglishLocale(context, baseURL ?? 'http://localhost:3101');
				const page = await context.newPage();
				await setupMember(page);
				await navigateToFeature(page, `/wg/${FIXTURE_WG.shareCode}/settings`);
				await dismissOnboarding(page);
				await expect(page.locator('html')).toHaveAttribute('lang', 'en-GB');
				await expect(languageSelect(page)).toBeVisible({ timeout: 60_000 });
				await expectNoHorizontalOverflow(page);
				await context.close();
			});
		}
	}
});
