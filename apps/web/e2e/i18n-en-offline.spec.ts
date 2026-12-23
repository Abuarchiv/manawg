// English offline: the offline page and the unsent entries in the data settings.
// Why: These screens are the fallback when the connection fails; a German string here breaks the calm.

import { expect, type Page, type Route, test } from '@playwright/test';
import {
	dismissOnboarding,
	FIXTURE_WG,
	navigateToFeature,
	seedLocalAccount,
	setupMember,
	skipUnlessFixtures,
} from './support/helpers';
import { expectNoGermanChrome, expectNoHorizontalOverflow, setEnglishLocale } from './support/i18n';

const SCHEMES = ['light', 'dark'] as const;
const WIDTHS = [320, 390] as const;
const HOUR_MS = 60 * 60 * 1000;
const KNOWN_WG = {
	code: FIXTURE_WG.shareCode,
	name: 'Fixture flat',
	lastVisitedAt: 1_758_272_400_000,
};

let nextKey = 1;

function queued(
	type: string,
	payload: Record<string, unknown>,
	extra: Record<string, unknown> = {},
) {
	const id = nextKey++;
	return {
		id: `${type}:${FIXTURE_WG.shareCode}:l-${id}`,
		idempotencyKey: `${String(id).padStart(8, '0')}-1111-4111-8111-111111111111`,
		type,
		wgId: FIXTURE_WG.id,
		shareCode: FIXTURE_WG.shareCode,
		memberId: FIXTURE_WG.memberId,
		createdAt: new Date().toISOString(),
		payload,
		...extra,
	};
}

const NO_CONNECTION = {
	attempts: 1,
	lastAttemptAt: new Date().toISOString(),
	lastError: 'Keine Verbindung: Wird gesendet, sobald du wieder Internet hast.',
	lastErrorMessage: {
		key: 'common.errors.withSubject',
		values: {
			subject: { key: 'offline.failure.noConnection.title' },
			detail: { key: 'offline.failure.noConnection.detail' },
		},
	},
	noConnection: true,
};

const SERVER_CHECK = {
	attempts: 1,
	lastAttemptAt: new Date().toISOString(),
	lastError: 'Server prüfen: 404:chore_not_found',
	lastErrorMessage: {
		key: 'offline.state.serverCheck',
		values: {
			title: { key: 'offline.failure.choreMissing.title' },
			detail: { key: 'offline.failure.choreMissing.detail' },
		},
	},
	needsReview: 'server',
};

async function mockMembership(page: Page, status = 200): Promise<void> {
	await page.route('**/api/wg/mine', (route: Route) =>
		route.fulfill({
			status,
			contentType: 'application/json',
			body: JSON.stringify(
				status === 200
					? {
							wgs: [
								{
									id: FIXTURE_WG.id,
									code: FIXTURE_WG.shareCode,
									name: KNOWN_WG.name,
									memberId: FIXTURE_WG.memberId,
								},
							],
						}
					: { error: 'auth_required', code: 'auth_required' },
			),
		}),
	);
}

async function seedState(page: Page, actions: unknown[]): Promise<void> {
	await setupMember(page);
	await seedLocalAccount(page);
	await page.addInitScript(
		({ wg, stored }) => {
			localStorage.setItem('manawg_known_wgs', JSON.stringify([wg]));
			localStorage.setItem('manawg:offline-actions', JSON.stringify(stored));
		},
		{ wg: KNOWN_WG, stored: actions },
	);
}

async function expectEnglishPage(page: Page, width: number): Promise<void> {
	await expect(page.locator('html')).toHaveAttribute('lang', 'en-GB');
	await expectNoGermanChrome(page);
	if (width === 320) await expectNoHorizontalOverflow(page);
}

test.describe('offline page in English', () => {
	skipUnlessFixtures();

	for (const colorScheme of SCHEMES) {
		for (const width of WIDTHS) {
			test(`queue, errors and flats render English at ${width}px (${colorScheme})`, async ({
				context,
				page,
				baseURL,
			}) => {
				test.setTimeout(180_000);
				await setEnglishLocale(context, baseURL ?? 'http://localhost:3101');
				await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
				await page.setViewportSize({ width, height: 780 });
				await mockMembership(page);
				await seedState(page, [
					queued('shopping.create', { name: 'Oat milk', quantity: '1' }),
					queued('absence.create', {
						memberId: FIXTURE_WG.memberId,
						startDate: '2026-11-01',
						endDate: '2026-11-03',
						reason: null,
					}),
					queued('announcement.create', {
						content: 'Boiler repaired',
						kind: 'info',
						imageUrl: null,
					}),
					queued(
						'shopping.update',
						{ itemId: 'item-1', name: 'Bread', bought: true },
						NO_CONNECTION,
					),
					queued('chore.complete', { choreId: 'chore-1' }, SERVER_CHECK),
					queued('chore.create', {
						title: 'Mop the hall',
						intervalDays: 7,
						assignedMemberId: null,
					}),
				]);

				await navigateToFeature(page, '/offline');
				await expect(page).toHaveTitle('Offline — ManaWG');
				await expect(page.getByRole('heading', { name: 'You are back online' })).toBeVisible({
					timeout: 60_000,
				});
				const list = page.getByRole('list', { name: 'Not sent yet' });
				await expect(list.getByRole('listitem')).toHaveCount(6);
				await expect(list.getByText('Mop the hall')).toBeVisible();
				await expect(list.getByText('Tick off task')).toBeVisible();
				await expect(list.getByText('Tick off Bread')).toBeVisible();
				await expect(list.getByText('Shopping list, just now').first()).toBeVisible();
				await expect(
					list.getByText('No connection: It will be sent once you are back online.'),
				).toBeVisible();
				await expect(list.getByText('The task is no longer in the cleaning rota.')).toBeVisible();
				await expect(list.getByRole('button', { name: 'Discard: Tick off task' })).toBeVisible();
				await expect(page.getByRole('link', { name: 'Edit entries' })).toBeVisible();
				await expect(page.getByRole('button', { name: 'Send now' })).toBeVisible();
				await expect(page.getByRole('link', { name: 'Back to Fixture flat' })).toBeVisible();
				await expectEnglishPage(page, width);
			});
		}
	}

	test('offline, signed-out and unreachable states render English', async ({
		context,
		page,
		baseURL,
	}) => {
		test.setTimeout(180_000);
		await setEnglishLocale(context, baseURL ?? 'http://localhost:3101');
		await page.setViewportSize({ width: 320, height: 780 });
		await mockMembership(page);
		await seedState(page, []);
		await navigateToFeature(page, '/offline');
		await expect(page.getByRole('heading', { name: 'You are back online' })).toBeVisible({
			timeout: 60_000,
		});
		await expect(page.getByText('All your entries are sent.')).toBeVisible();
		await expect(page.getByRole('link', { name: 'Back to Fixture flat' })).toBeVisible();

		await page.unroute('**/api/wg/mine');
		await context.setOffline(true);
		await page.evaluate(() => window.dispatchEvent(new Event('offline')));
		await expect(page.getByRole('heading', { name: 'You are offline' })).toBeVisible();
		await expect(page.getByText('Once you are back online, you can carry on here.')).toBeVisible();
		// Pages of a flat are never cached, so offline there is no way into it.
		await expect(page.getByRole('link', { name: 'Back to Fixture flat' })).toHaveCount(0);
		await expect(page.getByRole('button', { name: 'Check again' })).toBeVisible();
		await expectEnglishPage(page, 320);
	});

	test('a signed-out visitor and an unreachable server see English', async ({
		context,
		page,
		baseURL,
	}) => {
		test.setTimeout(180_000);
		await setEnglishLocale(context, baseURL ?? 'http://localhost:3101');
		await page.setViewportSize({ width: 320, height: 780 });
		await mockMembership(page, 401);
		await seedState(page, [queued('shopping.create', { name: 'Oat milk', quantity: null })]);
		await navigateToFeature(page, '/offline');
		await expect(page.getByRole('heading', { name: 'You are not signed in' })).toBeVisible({
			timeout: 60_000,
		});
		await expect(
			page.getByText('After you sign in, you will see what has not been sent yet.'),
		).toBeVisible();
		await expect(page.getByRole('link', { name: 'Sign in' })).toBeVisible();
		await expectEnglishPage(page, 320);

		await page.unroute('**/api/wg/mine');
		await page.route('**/api/wg/mine', (route) => route.abort());
		await page.reload();
		await expect(page.getByRole('heading', { name: 'Server not reachable' })).toBeVisible({
			timeout: 60_000,
		});
		await expect(page.getByText('What you entered stays saved on this device.')).toBeVisible();
		await expect(page.getByText('Oat milk')).toBeVisible();
		await expectEnglishPage(page, 320);
	});

	test('sending reports its result and keeps an entry the server refused', async ({
		context,
		page,
		baseURL,
	}) => {
		test.setTimeout(180_000);
		await setEnglishLocale(context, baseURL ?? 'http://localhost:3101');
		await page.setViewportSize({ width: 390, height: 780 });
		await mockMembership(page);
		let posts = 0;
		await page.route(`**/api/wg/${FIXTURE_WG.shareCode}/shopping`, (route) => {
			posts += 1;
			return posts === 1
				? route.fulfill({ status: 200, contentType: 'application/json', body: '{}' })
				: route.fulfill({
						status: 404,
						contentType: 'application/json',
						body: JSON.stringify({ error: 'item_not_found' }),
					});
		});
		await seedState(page, [
			queued('shopping.create', { name: 'Oat milk', quantity: null }),
			queued('shopping.create', { name: 'Bread', quantity: null }),
		]);
		await navigateToFeature(page, '/offline');
		await page.getByRole('button', { name: 'Send now' }).click();

		await expect(page.getByRole('status').filter({ hasText: '1 entry sent.' })).toBeVisible();
		await expect(page.getByText('This is no longer on the shopping list.')).toBeVisible();
		await expect(page.getByRole('listitem')).toHaveCount(1);
		await expectEnglishPage(page, 390);
	});
});

test.describe('unsent entries in the data settings in English', () => {
	skipUnlessFixtures();

	for (const colorScheme of SCHEMES) {
		for (const width of WIDTHS) {
			test(`reasons and discard render English at ${width}px (${colorScheme})`, async ({
				context,
				page,
				baseURL,
			}) => {
				test.setTimeout(180_000);
				await setEnglishLocale(context, baseURL ?? 'http://localhost:3101');
				await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
				await page.setViewportSize({ width, height: 780 });
				await page.route(`**/api/wg/${FIXTURE_WG.shareCode}/shopping`, (route) =>
					route.request().method() === 'GET'
						? route.fulfill({ json: { items: [] } })
						: route.abort(),
				);
				await seedState(page, [
					queued('shopping.create', { name: 'Oat milk', quantity: '1' }, NO_CONNECTION),
					queued(
						'announcement.create',
						{ content: 'Boiler repaired', kind: 'info', imageUrl: null },
						SERVER_CHECK,
					),
				]);

				await navigateToFeature(page, `/wg/${FIXTURE_WG.shareCode}/settings#data`);
				await dismissOnboarding(page);
				const section = page.getByRole('region', { name: 'Not sent' });
				await expect(section).toBeVisible({ timeout: 60_000 });
				await expect(section.getByRole('listitem')).toHaveCount(2);
				await expect(section.getByText('Shopping list, just now')).toBeVisible();
				await expect(
					section.getByText('The task is no longer in the cleaning rota.'),
				).toBeVisible();
				await expect(section.getByRole('button', { name: 'Edit: Boiler repaired' })).toBeVisible();
				await expect(section.getByRole('button', { name: 'Send now' })).toBeVisible();

				await section.getByRole('button', { name: 'Discard: Oat milk' }).click();
				const dialog = page.getByRole('dialog', { name: 'Discard entry?' });
				await expect(dialog.getByText('“Oat milk” was not sent and will be gone.')).toBeVisible();
				await expectEnglishPage(page, width);
				await dialog.getByRole('button', { name: 'Keep' }).click();
				await expect(dialog).toBeHidden();
				await section.getByRole('button', { name: 'Discard: Oat milk' }).click();
				await dialog.getByRole('button', { name: 'Discard' }).click();
				await expect(section.getByText('Oat milk')).toHaveCount(0);
				await expect(section.getByRole('listitem')).toHaveCount(1);
			});
		}
	}

	test('lost photos and expired entries say what happened and offer a way on', async ({
		context,
		page,
		baseURL,
	}) => {
		test.setTimeout(180_000);
		await setEnglishLocale(context, baseURL ?? 'http://localhost:3101');
		await page.setViewportSize({ width: 320, height: 780 });
		await mockMembership(page);
		let sentPhoto: unknown = 'not sent';
		await page.route(`**/api/wg/${FIXTURE_WG.shareCode}/announcements`, (route) => {
			if (route.request().method() !== 'POST') return route.fallback();
			sentPhoto = route.request().postDataJSON().imageUrl ?? null;
			return route.fulfill({ status: 201, json: {} });
		});
		await seedState(page, [
			queued(
				'announcement.create',
				{ content: 'Missing photo', kind: 'info', imageUrl: 'https://example.test/a.jpg' },
				{
					lastError: 'Das Foto ist nicht mehr auf diesem Gerät.',
					lastErrorMessage: { key: 'offline.state.imageMissing' },
					needsReview: 'imageMissing',
				},
			),
			queued(
				'shopping.create',
				{ name: 'Old milk', quantity: null },
				{ createdAt: new Date(Date.now() - 8 * 24 * HOUR_MS).toISOString() },
			),
		]);

		await navigateToFeature(page, `/wg/${FIXTURE_WG.shareCode}/settings#data`);
		await dismissOnboarding(page);
		const section = page.getByRole('region', { name: 'Not sent' });
		await expect(section).toBeVisible({ timeout: 60_000 });
		await expect(section.getByText('The photo is no longer on this device.')).toBeVisible();
		await expect(
			section.getByText('The entry may already be saved, check in the flat.'),
		).toBeVisible();
		await expect(
			section.getByRole('link', { name: 'Old milk: have a look in the flat' }),
		).toBeVisible();
		await expectEnglishPage(page, 320);

		await section.getByRole('button', { name: 'Missing photo: send without photo' }).click();
		await expect(section.getByText('Missing photo')).toHaveCount(0);
		expect(sentPhoto).toBeNull();
	});
});
