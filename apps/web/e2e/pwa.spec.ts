// PWA platform: service worker, install prompt, cold start, offline page and offline banner focus.
// Why: the installed app must open and degrade gracefully with no network.

import { writeFile } from 'node:fs/promises';
import { expect, type Page, type Route, test } from '@playwright/test';
import { FIXTURE_AUTH_USER_ID } from '../src/fixtures/data';
import { isIosLikeDevice } from '../src/shared/lib/pwa-install';
import {
	dismissOnboarding,
	FIXTURE_WG,
	navigateToFeature,
	seedLocalAccount,
	setupMember,
	skipUnlessFixtures,
} from './support/helpers';

test.describe('pwa platform', () => {
	test('iPadOS desktop Safari is treated as an iOS-like device', () => {
		expect(
			isIosLikeDevice({
				userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Safari/605.1.15',
				platform: 'MacIntel',
				maxTouchPoints: 5,
			}),
		).toBe(true);
		expect(
			isIosLikeDevice({
				userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Safari/605.1.15',
				platform: 'MacIntel',
				maxTouchPoints: 0,
			}),
		).toBe(false);
	});

	async function fireInstallEvent(page: import('@playwright/test').Page) {
		await page.evaluate(() => {
			const event = Object.assign(new Event('beforeinstallprompt'), {
				prompt: async () => {},
				userChoice: Promise.resolve({ outcome: 'dismissed' }),
			});
			window.dispatchEvent(event);
		});
	}

	test('a dismissed install prompt stays away for two weeks, then returns', async ({ page }) => {
		await page.goto('/');
		await fireInstallEvent(page);
		const install = page.getByRole('button', { name: 'Installieren', exact: true });
		await expect(install).toBeVisible();

		await page.getByRole('button', { name: 'Installationshinweis ausblenden' }).click();
		await expect(install).toHaveCount(0);
		await page
			.getByRole('region', { name: 'Das ist drin' })
			.getByRole('link', { name: /^Putzplan/ })
			.click();
		await expect(page).toHaveURL(/discover/);
		await expect(install).toHaveCount(0);

		// The dismissal is remembered on this device: the next start page stays quiet.
		await page.goto('/');
		await fireInstallEvent(page);
		await expect(install).toHaveCount(0);

		// After the cooldown the start page offers it again.
		await page.evaluate(() =>
			localStorage.setItem(
				'manawg-install-dismissed-at',
				String(Date.now() - 15 * 24 * 60 * 60 * 1000),
			),
		);
		await page.goto('/');
		await fireInstallEvent(page);
		await expect(install).toBeVisible();
	});

	test('the install prompt comes back after typing, a closed one does not', async ({ page }) => {
		await page.goto('/');
		await fireInstallEvent(page);
		const install = page.getByRole('button', { name: 'Installieren', exact: true });
		await expect(install).toBeVisible();

		const field = () =>
			page.evaluate(() => {
				const input = document.body.appendChild(document.createElement('input'));
				input.focus();
			});
		const leave = () => page.evaluate(() => (document.activeElement as HTMLElement).blur());
		await field();
		await expect(install).toHaveCount(0);
		await leave();
		await expect(install).toBeVisible();

		await page.getByRole('button', { name: 'Installationshinweis ausblenden' }).click();
		await field();
		await leave();
		// Longer than the pause after leaving a field.
		await page.waitForTimeout(600);
		await expect(install).toHaveCount(0);
	});

	test('browsers without a native prompt get the manual install steps', async ({ page }) => {
		await page.addInitScript(() => {
			delete (window as { onbeforeinstallprompt?: unknown }).onbeforeinstallprompt;
		});
		await page.goto('/');
		await page.getByRole('button', { name: 'Installieren', exact: true }).click();
		const steps = page.getByRole('dialog', { name: 'ManaWG als App' });
		await expect(steps).toBeVisible();
		await expect(steps.getByRole('listitem').first()).toBeVisible();
		await steps.getByRole('button', { name: 'Verstanden' }).click();
		await expect(steps).toBeHidden();
	});

	test('WG install prompt stays above and does not block the bottom navigation', async ({
		page,
	}, testInfo) => {
		await setupMember(page);
		await page.addInitScript(() => {
			delete (window as { onbeforeinstallprompt?: unknown }).onbeforeinstallprompt;
		});
		await navigateToFeature(page, `/wg/${FIXTURE_WG.shareCode}`);
		await dismissOnboarding(page);

		const prompt = page.locator('section[aria-label="App installieren"]');
		await expect(prompt).toBeVisible();
		await expect(prompt.getByRole('button', { name: 'Installieren' })).toBeVisible();
		const tabs = ['Start', 'Plan', 'Einkauf', 'Geld', 'Chat'];
		const bottomNav = page.getByRole('navigation', { name: 'WG Hauptnavigation' });
		for (const label of tabs) {
			// A badge count may follow a tab's name.
			await expect(bottomNav.getByRole('link', { name: new RegExp(`^${label}\\b`) })).toBeVisible();
		}

		const measurements: Array<{
			width: number;
			theme: 'light' | 'dark';
			textScale: '100%' | '200%';
			cardBottom: number;
			navTop: number;
			gap: number;
			sharedNavHeight: number;
			navItemHeights: number[];
		}> = [];
		for (const textScale of ['100%', '200%'] as const) {
			await page.evaluate((fontSize) => {
				document.documentElement.style.fontSize = fontSize;
			}, textScale);
			await expect
				.poll(() =>
					page.evaluate(() => {
						const nav = document.querySelector('nav[aria-label="WG Hauptnavigation"]');
						const sharedHeight = Number.parseFloat(
							getComputedStyle(document.documentElement).getPropertyValue('--app-nav-height'),
						);
						return (
							nav !== null && Math.abs(nav.getBoundingClientRect().height - sharedHeight) < 0.1
						);
					}),
				)
				.toBe(true);
			for (const theme of ['light', 'dark'] as const) {
				for (const width of [320, 390]) {
					await page.setViewportSize({ width, height: 844 });
					await page.emulateMedia({ colorScheme: theme });
					await expect
						.poll(() =>
							page.evaluate(() => {
								const nav = document.querySelector('nav[aria-label="WG Hauptnavigation"]');
								const sharedHeight = Number.parseFloat(
									getComputedStyle(document.documentElement).getPropertyValue('--app-nav-height'),
								);
								const promptCard = document.querySelector('section[aria-label="App installieren"]');
								if (!nav || !promptCard) return false;
								const navBounds = nav.getBoundingClientRect();
								return (
									Math.abs(navBounds.height - sharedHeight) < 0.1 &&
									promptCard.getBoundingClientRect().bottom <= navBounds.top
								);
							}),
						)
						.toBe(true);
					const [cardBox, navBox, navItemHeights, sharedNavHeight] = await Promise.all([
						prompt.boundingBox(),
						bottomNav.boundingBox(),
						bottomNav
							.getByRole('link')
							.evaluateAll((links) => links.map((link) => link.getBoundingClientRect().height)),
						page.evaluate(() =>
							Number.parseFloat(
								getComputedStyle(document.documentElement).getPropertyValue('--app-nav-height'),
							),
						),
					]);
					expect(cardBox).not.toBeNull();
					expect(navBox).not.toBeNull();
					if (!cardBox || !navBox)
						throw new Error('Prompt card or bottom navigation is not measurable');
					measurements.push({
						width,
						theme,
						textScale,
						cardBottom: cardBox.y + cardBox.height,
						navTop: navBox.y,
						gap: navBox.y - (cardBox.y + cardBox.height),
						sharedNavHeight,
						navItemHeights,
					});
					expect(sharedNavHeight).toBeCloseTo(navBox.height, 2);
					expect(navItemHeights.length).toBe(tabs.length);
					expect(navItemHeights.every((height) => height >= 44)).toBe(true);
					for (const label of tabs) {
						await bottomNav.getByRole('link', { name: label }).click({ trial: true });
					}
					await page.screenshot({
						path: testInfo.outputPath(
							`wg-install-${width}-${theme}-text-${textScale === '200%' ? '200' : '100'}.png`,
						),
						animations: 'disabled',
					});
					if (textScale === '200%') {
						const dismissButton = prompt.getByRole('button', {
							name: 'Installationshinweis ausblenden',
						});
						const installButton = prompt.getByRole('button', {
							name: 'Installieren',
						});
						await installButton.focus();
						await expect(installButton).toBeFocused();
						await page.keyboard.press('Tab');
						await expect(dismissButton).toBeFocused();
						await expect
							.poll(() => dismissButton.evaluate((element) => element.matches(':focus-visible')))
							.toBe(true);
						const [installBox, scrolledCardBox] = await Promise.all([
							installButton.boundingBox(),
							prompt.boundingBox(),
						]);
						expect(installBox).not.toBeNull();
						expect(scrolledCardBox).not.toBeNull();
						if (!installBox || !scrolledCardBox)
							throw new Error('Install action or scrollable card is not measurable');
						expect(installBox.y).toBeGreaterThanOrEqual(scrolledCardBox.y);
						expect(installBox.y + installBox.height).toBeLessThanOrEqual(
							scrolledCardBox.y + scrolledCardBox.height,
						);
						await installButton.click({ trial: true });
						await page.screenshot({
							path: testInfo.outputPath(`wg-install-${width}-${theme}-text-200-action.png`),
							animations: 'disabled',
						});
						await dismissButton.click({ trial: true });
					}
				}
			}
		}
		await writeFile(
			testInfo.outputPath('pwa-bottom-nav-bounds.json'),
			JSON.stringify(measurements, null, 2),
		);
		expect(measurements.filter((measurement) => measurement.gap < 0)).toEqual([]);
	});

	const wgFeatureTitles = [
		['recurring', 'Fixkosten — ManaWG'],
		['chores', 'Putzplan — ManaWG'],
		['shopping', 'Einkäufe — ManaWG'],
		['calendar', 'Kalender — ManaWG'],
		['import', 'Ausgaben importieren — ManaWG'],
		['expenses', 'Ausgaben — ManaWG'],
		['pinboard', 'Pinnwand — ManaWG'],
		['activity', 'Verlauf — ManaWG'],
		['reminders', 'Erinnerungen — ManaWG'],
		['settings', 'Einstellungen — ManaWG'],
		['supplies', 'Vorräte — ManaWG'],
	] as const;

	/** WCAG 2.4.2: each WG feature segment must publish its own descriptive title. */
	test('WG feature pages get distinct, descriptive document titles', async ({ page }) => {
		await setupMember(page);
		for (const [feature, title] of wgFeatureTitles) {
			await navigateToFeature(page, `/wg/${FIXTURE_WG.shareCode}/${feature}`);
			await dismissOnboarding(page);
			await expect.poll(() => page.title()).toBe(title);
		}
	});

	/**
	 * Guards metadata replacement through SPA navigation: feature title, another
	 * feature title, then the WG dashboard title from the parent layout.
	 */
	test('leaving a titled feature page via client-side navigation restores the WG dashboard title', async ({
		page,
	}) => {
		await setupMember(page);
		await navigateToFeature(page, `/wg/${FIXTURE_WG.shareCode}/chores`);
		await dismissOnboarding(page);
		await expect.poll(() => page.title()).toBe('Putzplan — ManaWG');

		const bottomNav = page.getByRole('navigation', { name: 'WG Hauptnavigation' });
		await bottomNav.getByRole('link', { name: 'Geld' }).click();
		await expect(page).toHaveURL(new RegExp(`/wg/${FIXTURE_WG.shareCode}/expenses`));
		await expect.poll(() => page.title()).toBe('Ausgaben — ManaWG');

		await bottomNav.getByRole('link', { name: 'Start' }).click();
		await expect(page).toHaveURL(new RegExp(`/wg/${FIXTURE_WG.shareCode}$`));
		// Fixture WG name (E2E_EXISTING_WG.name in src/fixtures/data.ts) is "Kastanienallee 12".
		await expect.poll(() => page.title()).toBe('Kastanienallee 12 — ManaWG');
	});
});

test.describe('cold pwa', () => {
	test('hydrates the offline fallback in a cold browser', async ({ browser }) => {
		const context = await browser.newContext({ serviceWorkers: 'allow' });
		const page = await context.newPage();
		const failedStaticAssets: string[] = [];
		page.on('requestfailed', (request) => {
			const path = new URL(request.url()).pathname;
			if (path.startsWith('/_next/static/') && /\.(?:js|css)$/i.test(path)) {
				failedStaticAssets.push(path);
			}
		});

		try {
			await page.goto('/');
			await expect
				.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker?.controller)), {
					timeout: 20_000,
				})
				.toBe(true);

			await context.setOffline(true);
			await page.goto('/cold-pwa-never-visited', { waitUntil: 'load' });

			await expect(page).toHaveTitle('Offline — ManaWG');
			await expect(page.locator('h1')).not.toHaveText('Verbindung wird geprüft…', {
				timeout: 15_000,
			});
			await expect(page.getByRole('button', { name: 'Erneut prüfen', exact: true })).toBeVisible();
			expect(failedStaticAssets).toEqual([]);
		} finally {
			await context.close();
		}
	});
});

test.describe('offline page', () => {
	const knownWg = {
		code: FIXTURE_WG.shareCode,
		name: 'Fixture WG',
		lastVisitedAt: 1_758_272_400_000,
	};

	const queuedAction = {
		id: `shopping:${FIXTURE_WG.shareCode}:offline-test`,
		idempotencyKey: '11111111-1111-4111-8111-111111111111',
		type: 'shopping.create',
		wgId: FIXTURE_WG.id,
		shareCode: FIXTURE_WG.shareCode,
		memberId: FIXTURE_WG.memberId,
		createdAt: new Date().toISOString(),
		payload: { name: 'Milch', quantity: '1L' },
	};

	async function seedOfflineState(page: Page): Promise<void> {
		await seedLocalAccount(page);
		await page.addInitScript(
			({ storedWg, storedAction }) => {
				localStorage.setItem('manawg_known_wgs', JSON.stringify([storedWg]));
				localStorage.setItem('manawg:offline-actions', JSON.stringify([storedAction]));
			},
			{ storedWg: knownWg, storedAction: queuedAction },
		);
	}

	async function fulfillMembership(route: Route, status = 200): Promise<void> {
		await route.fulfill({
			status,
			contentType: 'application/json',
			body: JSON.stringify(
				status === 200
					? {
							wgs: [
								{
									id: FIXTURE_WG.id,
									code: FIXTURE_WG.shareCode,
									name: knownWg.name,
									memberId: FIXTURE_WG.memberId,
								},
							],
						}
					: { error: 'auth_required', code: 'auth_required' },
			),
		});
	}

	test.describe('Offline fallback page', () => {
		test.setTimeout(300_000);

		test('shows an honest "checking" state instead of a false reconnected message', async ({
			page,
		}) => {
			const pageErrors: string[] = [];
			page.on('pageerror', (error) => pageErrors.push(error.message));
			let resolveRoute: (() => void) | undefined;
			const gate = new Promise<void>((resolve) => {
				resolveRoute = resolve;
			});
			await page.route('**/api/wg/mine', async (route) => {
				await gate;
				await fulfillMembership(route);
			});
			await seedOfflineState(page);
			const navigation = navigateToFeature(page, '/offline');

			await expect(page.getByRole('heading', { name: 'Verbindung wird geprüft' })).toBeVisible();
			await expect(page.getByRole('heading', { name: 'Du bist wieder online' })).toHaveCount(0);

			resolveRoute?.();
			await navigation;
			await expect(page.getByRole('heading', { name: 'Du bist wieder online' })).toBeVisible();
			expect(pageErrors).toEqual([]);
		});

		test('keeps queued actions visible when the browser is offline', async ({ page, context }) => {
			await page.route('**/api/wg/mine', (route) => fulfillMembership(route));
			await seedOfflineState(page);
			await navigateToFeature(page, '/offline');

			await expect(page.getByText('Einkaufsliste, gerade eben')).toBeVisible();
			await page.unroute('**/api/wg/mine');
			await context.setOffline(true);
			await page.evaluate(() => window.dispatchEvent(new Event('offline')));

			await expect(page.getByRole('heading', { name: 'Du bist offline' })).toBeVisible();
			await expect(page.getByText('Einkaufsliste, gerade eben')).toBeVisible();
			await expect(page.getByText('Milch')).toBeVisible();
		});

		test('the shopping list seen last can be ticked off without a connection', async ({ page }) => {
			await page.route('**/api/wg/mine', (route) => route.abort());
			await seedOfflineState(page);
			await page.addInitScript(
				({ wg, authUserId }) => {
					if (localStorage.getItem(`manawg:shopping-list:${wg.shareCode}`)) return;
					const item = { addedByMemberId: wg.memberId, boughtAt: null, boughtByMemberId: null };
					const at = new Date().toISOString();
					localStorage.setItem(
						`manawg:shopping-list:${wg.shareCode}`,
						JSON.stringify({
							wgId: wg.id,
							memberId: wg.memberId,
							authUserId,
							savedAt: Date.now(),
							items: [
								{
									...item,
									id: 'item-1',
									name: 'Brot',
									quantity: '2',
									createdAt: at,
									updatedAt: at,
								},
							],
						}),
					);
				},
				{ wg: FIXTURE_WG, authUserId: FIXTURE_AUTH_USER_ID },
			);
			await navigateToFeature(page, '/offline');

			const list = page.getByRole('region', { name: 'Einkaufsliste' });
			const bread = list.getByRole('checkbox', { name: 'Brot: gekauft' });
			// What still waits belongs to the list as well, and stands only there.
			await expect(list.getByRole('checkbox', { name: 'Milch: gekauft' })).toBeVisible();
			await expect(page.getByText('Milch')).toHaveCount(1);
			const waiting = () =>
				page.evaluate(() =>
					JSON.parse(localStorage.getItem('manawg:offline-actions') ?? '[]').map(
						(entry: { type: string }) => entry.type,
					),
				);

			await list.getByText('Brot').click();
			await expect(bread).toBeChecked();
			expect(await waiting()).toEqual(['shopping.create', 'shopping.update']);
			await bread.click();
			await expect(bread).not.toBeChecked();
			expect(await waiting()).toEqual(['shopping.create']);
		});

		test('offers the remembered WG offline when an identity exists but nothing is queued', async ({
			page,
			context,
		}) => {
			await page.route('**/api/wg/mine', (route) => fulfillMembership(route));
			await setupMember(page);
			await seedLocalAccount(page);
			await page.addInitScript((storedWg) => {
				localStorage.setItem('manawg_known_wgs', JSON.stringify([storedWg]));
			}, knownWg);
			await navigateToFeature(page, '/offline');
			await expect(page.getByRole('heading', { name: 'Du bist wieder online' })).toBeVisible();
			await page.unroute('**/api/wg/mine');
			await context.setOffline(true);
			await page.evaluate(() => window.dispatchEvent(new Event('offline')));

			await expect(page.getByRole('heading', { name: 'Du bist offline' })).toBeVisible();
			// Pages of a flat are not cached: offline there is no link into a dead end.
			await expect(page.getByRole('link', { name: /Fixture WG/ })).toHaveCount(0);
			await expect(
				page.getByText('Sobald du wieder online bist, geht es hier weiter.'),
			).toBeVisible();
		});

		test('keeps queued actions visible when the server is unreachable', async ({ page }) => {
			await page.route('**/api/wg/mine', (route) => route.abort());
			await seedOfflineState(page);
			await navigateToFeature(page, '/offline');

			await expect(page.getByRole('heading', { name: 'Server nicht erreichbar' })).toBeVisible();
			await expect(page.getByText('Einkaufsliste, gerade eben')).toBeVisible();
			await expect(page.getByText('Milch')).toBeVisible();
		});

		test('hides local actions when the account is unauthenticated', async ({ page }) => {
			await page.route('**/api/wg/mine', (route) => fulfillMembership(route, 401));
			await seedOfflineState(page);
			await navigateToFeature(page, '/offline');

			await expect(page.getByRole('heading', { name: 'Du bist nicht angemeldet' })).toBeVisible();
			await expect(
				page.getByText('Nach der Anmeldung siehst du, was noch nicht gesendet wurde.'),
			).toBeVisible();
			await expect(page.getByText('Milch')).toHaveCount(0);
			await expect(page.getByText('Fixture WG')).toHaveCount(0);
		});

		test('confirms a successful synchronization and clears the action', async ({ page }) => {
			await page.route('**/api/wg/mine', (route) => fulfillMembership(route));
			await page.route(`**/api/wg/${FIXTURE_WG.shareCode}/shopping`, (route) =>
				route.fulfill({ status: 200, contentType: 'application/json', body: '{}' }),
			);
			await seedOfflineState(page);
			await navigateToFeature(page, '/offline');

			await page.getByRole('button', { name: 'Jetzt senden' }).click();

			await expect(page.getByText('1 Eintrag gesendet.')).toBeVisible();
			await expect(page.getByText('Alle deine Einträge sind gesendet.')).toBeVisible();
			await expect(page.getByText('Milch')).toHaveCount(0);
		});

		test('a 429 stops the replay after one request and keeps every action queued', async ({
			page,
		}) => {
			await page.route('**/api/wg/mine', (route) => fulfillMembership(route));
			let posts = 0;
			await page.route(`**/api/wg/${FIXTURE_WG.shareCode}/shopping`, (route) => {
				posts += 1;
				return route.fulfill({
					status: 429,
					contentType: 'application/json',
					body: JSON.stringify({ error: 'rate_limited' }),
				});
			});
			await seedLocalAccount(page);
			await page.addInitScript(
				({ storedWg, storedActions }) => {
					localStorage.setItem('manawg_known_wgs', JSON.stringify([storedWg]));
					localStorage.setItem('manawg:offline-actions', JSON.stringify(storedActions));
				},
				{
					storedWg: knownWg,
					storedActions: [
						queuedAction,
						{
							...queuedAction,
							id: `shopping:${FIXTURE_WG.shareCode}:offline-test-2`,
							idempotencyKey: '22222222-2222-4222-8222-222222222222',
							payload: { name: 'Brot', quantity: null },
						},
					],
				},
			);
			await navigateToFeature(page, '/offline');

			await page.getByRole('button', { name: 'Jetzt senden' }).click();

			await expect(page.getByText('Gerade war es zu viel auf einmal')).toBeVisible();
			await expect(page.getByText('Brot')).toBeVisible();
			await expect(page.getByRole('list').getByRole('listitem')).toHaveCount(2);
			expect(posts).toBe(1);
		});
	});
});

test.describe('offline banner focus', () => {
	skipUnlessFixtures();

	// WCAG 2.4.11: the sticky offline banner must not cover focused content or the
	// sticky page header.
	test('offline banner keeps focused content and the sticky header clear', async ({
		page,
		context,
	}) => {
		await page.setViewportSize({ width: 320, height: 640 });
		await page.emulateMedia({ reducedMotion: 'reduce' });
		await setupMember(page);
		await navigateToFeature(page, `/wg/${FIXTURE_WG.shareCode}/settings#access`);
		await dismissOnboarding(page);

		const target = page.getByRole('button', { name: 'Einladen', exact: true });
		await expect(target).toBeVisible();
		await page.waitForLoadState('networkidle');

		await context.setOffline(true);
		const banner = page.locator('[data-offline-banner]');
		await expect(banner).toBeVisible();

		// Park the target under the banner: still inside the viewport, so focus only
		// scrolls it clear if scroll-padding marks the banner area as obscured.
		await target.evaluate((el) => window.scrollBy(0, el.getBoundingClientRect().top - 10));
		await target.focus();

		const bannerBox = await banner.boundingBox();
		const targetBox = await target.boundingBox();
		const headerBox = await page.getByRole('banner').boundingBox();
		if (!bannerBox || !targetBox || !headerBox) throw new Error('banner parts not measurable');
		const bannerBottom = bannerBox.y + bannerBox.height;
		expect(bannerBox.height).toBeGreaterThanOrEqual(44);
		expect(bannerBox.x + bannerBox.width).toBeLessThanOrEqual(320);
		expect(headerBox.y).toBeGreaterThanOrEqual(bannerBottom);
		expect(targetBox.y).toBeGreaterThanOrEqual(headerBox.y + headerBox.height);

		await context.setOffline(false);
	});
});

test('the splash of the installed app ends on its own, before the scripts are there', async ({
	page,
}) => {
	await page.addInitScript(() => sessionStorage.setItem('manawg:splash-demo', '1'));
	await page.route('**/_next/static/chunks/*.js', (route) => route.abort());
	await page.goto('/login', { waitUntil: 'commit' });
	const splash = page.locator('[data-splash-overlay]');
	await expect(splash).toBeVisible();
	await expect(splash).toBeHidden({ timeout: 4000 });
});
