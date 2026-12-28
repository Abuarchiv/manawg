// Offline queue and client caching: drafts, cached fetch revisit, optimistic action rollback.
// Why: queued writes must replay once and failures must roll back visibly.

import { expect, test } from '@playwright/test';
import { isEmptyModuleDraft } from '../src/core/offline/drafts';
import { E2E_EXISTING_WG } from '../src/fixtures/data';
import {
	dismissOnboarding,
	FIXTURE_WG,
	navigateToFeature,
	setupMember,
	skipUnlessFixtures,
} from './support/helpers';

test.describe('offline drafts', () => {
	const MEMBER = 'member-1';
	const emptyChoreDraft = {
		title: '',
		recurrenceType: 'days',
		intervalDays: 7,
		assignedMemberId: '',
		absenceMemberId: MEMBER,
		absenceStartDate: '',
		absenceEndDate: '',
		absenceReason: '',
		queueEditId: null,
	};

	test('an untouched Putzplan draft with absence fields counts as empty', () => {
		expect(isEmptyModuleDraft('chore', emptyChoreDraft, MEMBER)).toBe(true);
		expect(isEmptyModuleDraft('chore', { ...emptyChoreDraft, title: 'Bad' }, MEMBER)).toBe(false);
		expect(
			isEmptyModuleDraft('chore', { ...emptyChoreDraft, absenceReason: 'Urlaub' }, MEMBER),
		).toBe(false);
	});
});

test.describe('wg cached fetch', () => {
	skipUnlessFixtures();
	test.use({ hasTouch: true, isMobile: true });

	const SHARE_CODE = FIXTURE_WG.shareCode;
	for (const leaveWg of [false, true]) {
		test(
			leaveWg
				? 'leaving the WG cancels an in-flight offline replay'
				: 'a WG settings refresh preserves an in-flight offline replay',
			async ({ page }) => {
				await setupMember(page);
				await page.route('**/api/wg/*/members', (route) =>
					route.fulfill({
						json: {
							members: [E2E_EXISTING_WG.member],
							viewerIsAdmin: true,
						},
					}),
				);
				let memberReads = 0;
				await page.route(`**/api/wg/${SHARE_CODE}`, (route) => {
					if (route.request().method() === 'PATCH') return route.fulfill({ json: { ok: true } });
					memberReads += 1;
					return route.fallback();
				});
				let started: () => void = () => {};
				let release: () => void = () => {};
				const requestStarted = new Promise<void>((resolve) => {
					started = resolve;
				});
				const responseGate = new Promise<void>((resolve) => {
					release = resolve;
				});
				let writes = 0;
				await page.route(`**/api/wg/${SHARE_CODE}/announcements`, async (route) => {
					if (route.request().method() !== 'POST') return route.fallback();
					writes += 1;
					started();
					await responseGate;
					return route.fulfill({ json: { announcement: { id: 'saved-announcement' } } });
				});
				await navigateToFeature(page, `/wg/${SHARE_CODE}/settings`);
				const name = page.getByLabel('Name eurer WG');
				// The name in the stage turns into a field on tap.
				const rename = page.getByRole('button', { name: /WG umbenennen$/ });
				await expect(rename).toBeVisible();
				await page.evaluate(() => {
					const originalFetch = window.fetch;
					window.fetch = (input, init) => {
						if (String(input).endsWith('/announcements')) {
							init?.signal?.addEventListener('abort', () => {
								sessionStorage.setItem('test:announcement-aborted', '1');
							});
						}
						return originalFetch(input, init);
					};
				});
				await page.evaluate((wg) => {
					localStorage.setItem(
						'manawg:offline-actions',
						JSON.stringify([
							{
								id: 'announcement.create:refresh-test',
								idempotencyKey: '00000001-1111-4111-8111-111111111111',
								type: 'announcement.create',
								wgId: wg.id,
								shareCode: wg.shareCode,
								memberId: wg.memberId,
								createdAt: new Date().toISOString(),
								payload: { content: 'Boiler repaired', kind: 'info', imageUrl: null },
							},
						]),
					);
					window.dispatchEvent(new Event('focus'));
				}, FIXTURE_WG);
				await requestStarted;
				try {
					if (leaveWg) {
						await page.getByRole('link', { name: 'Zugang', exact: true }).click();
						await page.locator('a[href="/login"]:visible').click();
						await expect
							.poll(() => page.evaluate(() => sessionStorage.getItem('test:announcement-aborted')))
							.toBe('1');
						await expect(page).toHaveURL(/\/login$/);
					} else {
						const readsBeforeRefresh = memberReads;
						await rename.click();
						await name.fill('Refreshed fixture WG');
						await name.press('Enter');
						await expect(page.getByText('WG-Name gespeichert.')).toBeVisible();
						await expect.poll(() => memberReads).toBeGreaterThan(readsBeforeRefresh);
					}
				} finally {
					release();
				}
				await expect
					.poll(() =>
						page.evaluate(
							() => JSON.parse(localStorage.getItem('manawg:offline-actions') ?? '[]').length,
						),
					)
					.toBe(leaveWg ? 1 : 0);
				expect(writes).toBe(1);
			},
		);
	}

	const shoppingItems = [
		{
			id: 'shopping-oat-milk',
			addedByMemberId: FIXTURE_WG.memberId,
			name: 'Ungesüßte Hafermilch',
			quantity: '1 Packung',
			boughtAt: null,
			boughtByMemberId: null,
			createdAt: '2026-09-20T08:00:00.000Z',
		},
	];

	test('a page opened for the first time without a connection stands, and its sheet follows', async ({
		context,
		page,
	}) => {
		await setupMember(page);
		await navigateToFeature(page, `/wg/${SHARE_CODE}/shopping`);
		await dismissOnboarding(page);
		// The nav fetches the pages behind it, but not the closed sheets on them.
		await page.waitForLoadState('networkidle');
		await context.setOffline(true);
		await page.getByRole('navigation').getByRole('link', { name: /^Plan/ }).click();
		await expect(page.getByRole('heading', { name: 'Putzplan', exact: true })).toBeVisible();
		await page.getByRole('button', { name: 'Neu', exact: true }).click();
		await page.getByRole('menuitem', { name: 'Aufgabe' }).click();
		await expect(page.getByRole('dialog', { name: 'Neue Putzaufgabe' })).toBeHidden();
		await context.setOffline(false);
		await expect(page.getByRole('dialog', { name: 'Neue Putzaufgabe' })).toBeVisible();
	});

	test('cached shopping content stays visible while a revisit is revalidating', async ({
		page,
	}) => {
		await page.setViewportSize({ width: 390, height: 844 });
		await page.emulateMedia({ reducedMotion: 'reduce' });
		await setupMember(page);

		let shoppingReads = 0;
		let holdNextShoppingRead = false;
		let markSecondReadStarted: () => void = () => {};
		let releaseSecondRead: () => void = () => {};
		const secondReadStarted = new Promise<void>((resolve) => {
			markSecondReadStarted = resolve;
		});
		const secondReadGate = new Promise<void>((resolve) => {
			releaseSecondRead = resolve;
		});

		await page.route(`**/api/wg/${SHARE_CODE}/shopping*`, async (route) => {
			if (route.request().method() !== 'GET') return route.continue();
			shoppingReads += 1;
			if (holdNextShoppingRead) {
				holdNextShoppingRead = false;
				markSecondReadStarted();
				await secondReadGate;
			}
			return route.fulfill({ json: { items: shoppingItems } });
		});
		await page.route(`**/api/wg/${SHARE_CODE}`, (route) =>
			route.fulfill({
				json: {
					wg: {
						id: E2E_EXISTING_WG.id,
						name: E2E_EXISTING_WG.name,
						shareCode: E2E_EXISTING_WG.shareCode,
						createdAt: '2026-09-20T08:00:00.000Z',
					},
					members: [
						E2E_EXISTING_WG.member,
						{ id: '0ab8c8f2-5d03-4a84-aadc-4c5d7e8abf55', name: 'Mina', color: '#0f766e' },
					],
					currentMember: {
						memberId: E2E_EXISTING_WG.member.id,
						name: E2E_EXISTING_WG.member.name,
					},
				},
			}),
		);
		await page.route(`**/api/wg/${SHARE_CODE}/inventory*`, (route) =>
			route.fulfill({ json: { items: [], grouped: {} } }),
		);

		await navigateToFeature(page, `/wg/${SHARE_CODE}/supplies`);
		await expect(page.getByRole('heading', { name: 'Vorräte' })).toBeVisible();
		await navigateToFeature(page, `/wg/${SHARE_CODE}/shopping`);
		await dismissOnboarding(page);
		const item = page.getByRole('checkbox', { name: 'Ungesüßte Hafermilch erledigen' });
		await expect(item).toBeVisible();

		const inventoryLink = page.getByRole('main').getByRole('link', { name: /^Vorräte/ });
		await inventoryLink.click();
		await expect(page).toHaveURL(new RegExp(`/wg/${SHARE_CODE}/supplies$`));
		await expect(page.getByRole('heading', { name: 'Vorräte' })).toBeVisible();
		const shoppingLink = page.getByRole('link', { name: 'Zurück zu Einkauf' });
		holdNextShoppingRead = true;
		await shoppingLink.click();
		await expect(page).toHaveURL(new RegExp(`/wg/${SHARE_CODE}/shopping$`));
		await secondReadStarted;

		try {
			await expect(item).toBeVisible({ timeout: 250 });
		} finally {
			releaseSecondRead();
		}
		await expect(item).toBeVisible();
		expect(shoppingReads).toBeGreaterThanOrEqual(2);
	});

	test('a failed revisit refresh keeps the cached Putzplan and settles to a retryable error', async ({
		page,
	}) => {
		await page.setViewportSize({ width: 390, height: 844 });
		await page.emulateMedia({ reducedMotion: 'reduce' });
		await setupMember(page);

		const chore = {
			id: 'chore-bath',
			title: 'Bad putzen',
			intervalDays: 7,
			recurrenceType: 'days',
			nextDueAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
			assignedMemberId: E2E_EXISTING_WG.member.id,
			lastCompletedAt: null,
			lastCompletedByName: null,
			openGapCountForAssignee: 0,
		};
		let choreReads = 0;
		await page.route(`**/api/wg/${SHARE_CODE}/chores`, (route) => {
			choreReads += 1;
			return choreReads === 1
				? route.fulfill({ json: { chores: [chore], monthCompletions: {} } })
				: route.fulfill({ status: 503, json: { error: 'server_error' } });
		});
		await page.route(`**/api/wg/${SHARE_CODE}/absences`, (route) =>
			route.fulfill({ json: { absences: [] } }),
		);
		await page.route(`**/api/wg/${SHARE_CODE}/shopping*`, (route) =>
			route.fulfill({ json: { items: [] } }),
		);

		await navigateToFeature(page, `/wg/${SHARE_CODE}/chores`);
		await dismissOnboarding(page);
		const row = page.locator(`#chore-${chore.id}`);
		await expect(row).toBeVisible();

		const tabs = page.getByRole('navigation', { name: 'WG Hauptnavigation' });
		await tabs.getByRole('link', { name: 'Einkauf', exact: true }).click();
		await expect(page.getByRole('heading', { name: 'Einkäufe' })).toBeVisible();
		await tabs.getByRole('link', { name: /^Plan/ }).click();

		await expect(page.getByText('Putzplan konnte nicht geladen werden')).toBeVisible();
		await expect(row).toBeVisible();
		await expect(page.getByRole('button', { name: 'Putzplan erneut laden' })).toBeEnabled();
		await expect(page.locator('[aria-busy="true"]')).toHaveCount(0);
		expect(choreReads).toBeGreaterThanOrEqual(2);
	});

	test('revoked membership hides the WG shell after member refresh', async ({ page }) => {
		await setupMember(page);
		await page.route(`**/api/wg/${SHARE_CODE}/members`, (route) =>
			route.fulfill({ status: 401, json: { error: 'member_deactivated' } }),
		);
		await navigateToFeature(page, `/wg/${SHARE_CODE}`);

		await expect(
			page.getByRole('heading', { name: 'Du bist nicht mehr in dieser WG' }),
		).toBeVisible();
		await expect(page.getByRole('link', { name: /Chat öffnen/ })).toHaveCount(0);
	});
});

test.describe('wg optimistic actions', () => {
	skipUnlessFixtures();
	test.use({ hasTouch: true, isMobile: true });

	const SHARE_CODE = FIXTURE_WG.shareCode;
	const CHORE_ID = 'chore-bath';

	test('a failed chore completion keeps the row and says why', async ({ page }) => {
		await page.setViewportSize({ width: 390, height: 844 });
		await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'reduce' });
		await setupMember(page);

		const chore = {
			id: CHORE_ID,
			title: 'Bad putzen',
			intervalDays: 7,
			recurrenceType: 'days',
			nextDueAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
			assignedMemberId: FIXTURE_WG.memberId,
			lastCompletedAt: null,
			lastCompletedByName: null,
			openGapCountForAssignee: 0,
		};
		let startFailure: () => void = () => {};
		let releaseFailure: () => void = () => {};
		const failureStarted = new Promise<void>((resolve) => {
			startFailure = resolve;
		});
		const failureGate = new Promise<void>((resolve) => {
			releaseFailure = resolve;
		});

		await page.route(`**/api/wg/${SHARE_CODE}/chores`, (route) =>
			route.fulfill({ json: { chores: [chore], monthCompletions: {} } }),
		);
		await page.route(`**/api/wg/${SHARE_CODE}/absences`, (route) =>
			route.fulfill({ json: { absences: [] } }),
		);
		await page.route(`**/api/wg/${SHARE_CODE}/chores/${CHORE_ID}/complete`, async (route) => {
			startFailure();
			await failureGate;
			return route.fulfill({ status: 500, json: { error: 'completion_insert_failed' } });
		});

		await navigateToFeature(page, `/wg/${SHARE_CODE}/chores`);
		await dismissOnboarding(page);
		const row = page.locator(`#chore-${CHORE_ID}`);
		const done = page.getByRole('button', { name: 'Als erledigt markieren: Bad putzen' });
		await done.click();
		await failureStarted;
		await expect(row).toBeVisible();
		releaseFailure();

		await expect(row).toBeVisible();
		await expect(done).toBeEnabled();
		await expect(page.locator('#chore-action-error')).toContainText(
			'Die Erledigung konnte nicht vollständig gespeichert werden: Lade den Plan neu und prüfe den Verlauf.',
		);
	});
});

test.describe('offline status announcement', () => {
	skipUnlessFixtures();

	test('an always-mounted status region announces going offline and back online', async ({
		context,
		page,
	}) => {
		await setupMember(page);
		await navigateToFeature(page, `/wg/${FIXTURE_WG.shareCode}/shopping`);
		await dismissOnboarding(page);
		await page.waitForLoadState('networkidle');

		const status = page.locator('[data-offline-banner-status]');
		await expect(status).toHaveCount(1);
		await expect(status).toHaveText('');

		await context.setOffline(true);
		await page.evaluate(() => window.dispatchEvent(new Event('offline')));
		await expect(status).toHaveText('Du bist offline.');
		// The visible bar is not a second live region, so the text is read once.
		await expect(page.locator('[data-offline-banner]')).not.toHaveAttribute('aria-live', /.*/);
		expect(
			await page.locator('[data-offline-banner]').evaluate((el) => el.tagName.toLowerCase()),
		).toBe('div');

		await context.setOffline(false);
		await page.evaluate(() => window.dispatchEvent(new Event('online')));
		await expect(status).toHaveText('Wieder online.');
		await expect(page.locator('[data-offline-banner]')).toHaveCount(0);
	});

	test('the queued banner stays a polite live region while online', async ({ page }) => {
		await setupMember(page);
		await page.addInitScript(
			({ wg }) => {
				localStorage.setItem(
					'manawg:offline-actions',
					JSON.stringify([
						{
							id: `announcement.create:${wg.shareCode}:l-1`,
							idempotencyKey: '00000001-1111-4111-8111-111111111111',
							type: 'announcement.create',
							wgId: wg.id,
							shareCode: wg.shareCode,
							memberId: wg.memberId,
							createdAt: new Date().toISOString(),
							payload: { content: 'Boiler repaired', kind: 'info', imageUrl: null },
							attempts: 1,
							lastAttemptAt: new Date().toISOString(),
							lastError: 'Server prüfen: 404:chore_not_found',
							needsReview: 'server',
						},
					]),
				);
			},
			{ wg: FIXTURE_WG },
		);
		await navigateToFeature(page, `/wg/${FIXTURE_WG.shareCode}/shopping`);
		await dismissOnboarding(page);

		const banner = page.locator('[data-offline-banner]');
		await expect(banner).toBeVisible();
		await expect(banner).toHaveAttribute('aria-live', 'polite');
		expect(await banner.evaluate((el) => el.tagName.toLowerCase())).toBe('output');
	});
});
