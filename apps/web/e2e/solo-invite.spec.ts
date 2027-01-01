// The invitation stays one tap away while nobody else lives in the WG.
// Why: a creator who skipped the invite step has no other reminder that flatmates are missing.

import { expect, type Page, test } from '@playwright/test';
import { E2E_CREATED_WG, E2E_EXISTING_WG } from '../src/fixtures/data';
import {
	dismissOnboarding,
	EMPTY_DASHBOARD,
	FIXTURE_WG,
	mockDashboard,
	mockUnreadCount,
	navigateToFeature,
	SOLO_WG,
	setupMember,
	skipUnlessFixtures,
} from './support/helpers';
import { strictBrowser } from './support/strict-browser';

const SOLO_BASE = `/api/wg/${SOLO_WG.shareCode}`;
const DUO_BASE = `/api/wg/${FIXTURE_WG.shareCode}`;
const SOLO_TEXT = 'Du bist noch allein in der WG.';
const DAY_MS = 86_400_000;

const inviteButton = (page: Page) =>
	page.getByRole('button', { name: 'Mitbewohner einladen', exact: true });

async function mockEmptyLists(page: Page, base: string): Promise<void> {
	await page.route(`**${base}/expenses*`, (route) =>
		route.fulfill({ json: { expenses: [], payments: [] } }),
	);
	await page.route(`**${base}/shopping*`, (route) => route.fulfill({ json: { items: [] } }));
	await page.route(`**${base}/chores*`, (route) => route.fulfill({ json: { chores: [] } }));
	await mockDashboard(page, base, EMPTY_DASHBOARD);
	await mockUnreadCount(page, base);
}

async function open(page: Page, shareCode: string, path = ''): Promise<void> {
	await navigateToFeature(page, `/wg/${shareCode}${path}`);
	await dismissOnboarding(page);
}

const OLD_INVITE_ID = '1f0c4b5e-2a3d-4e6f-8a9b-0c1d2e3f4a5b';

/** Every `POST /invites` of the WG, the request that creates a new link. */
function createdLinks(page: Page, base: string): string[] {
	const created: string[] = [];
	page.on('request', (request) => {
		if (request.method() === 'POST' && new URL(request.url()).pathname === `${base}/invites`) {
			created.push(request.url());
		}
	});
	return created;
}

/** Members route of the solo WG; Mina is in once `joined()` says so. */
async function mockRoster(page: Page, joined: () => boolean): Promise<void> {
	await page.route(`**${SOLO_BASE}/members`, (route) =>
		route.fulfill({
			json: {
				members: [
					{ id: SOLO_WG.memberId, name: 'Smoke Tester', color: null, active: true },
					...(joined()
						? [
								{
									id: '0ab8c8f2-5d03-4a84-aadc-4c5d7e8abf55',
									name: 'Mina',
									color: null,
									active: true,
								},
							]
						: []),
				],
				viewerIsAdmin: true,
			},
		}),
	);
}

test.describe('solo invite row', () => {
	skipUnlessFixtures();

	test.beforeEach(async ({ page }) => {
		await setupMember(page);
	});

	for (const [path, emptyText] of [
		['/expenses', 'Noch keine Ausgaben'],
		['/shopping', 'Die Liste ist leer'],
		['/chores', 'Noch keine Aufgaben'],
	] as const) {
		test(`a solo WG shows the invite on the empty ${path} page`, async ({ page }) => {
			await mockEmptyLists(page, SOLO_BASE);
			await open(page, SOLO_WG.shareCode, path);
			await expect(page.getByText(SOLO_TEXT)).toBeVisible();
			await expect(
				page.getByRole('button', { name: 'Mitbewohner einladen', exact: true }),
			).toBeVisible();
		});

		test(`a WG with flatmates shows no invite on the empty ${path} page`, async ({ page }) => {
			await mockEmptyLists(page, DUO_BASE);
			await open(page, FIXTURE_WG.shareCode, path);
			await expect(page.getByText(emptyText)).toBeVisible();
			await expect(page.getByText(SOLO_TEXT)).toHaveCount(0);
		});
	}

	test('a solo WG keeps the invite above a filled expense list', async ({ page }) => {
		await mockEmptyLists(page, SOLO_BASE);
		await open(page, SOLO_WG.shareCode, '/expenses');
		await page.route(`**${SOLO_BASE}/expenses*`, (route) =>
			route.fulfill({
				json: {
					expenses: [
						{
							id: '5f1d6e2a-0f1e-4a53-9a39-0f8a8d6a1b11',
							wgId: E2E_CREATED_WG.id,
							paidByMemberId: SOLO_WG.memberId,
							description: 'Putzmittel',
							category: 'household',
							amountCents: 1250,
							currency: 'EUR',
							createdAt: new Date().toISOString(),
							splits: [],
						},
					],
					payments: [],
				},
			}),
		);
		await page.reload();
		await dismissOnboarding(page);
		await expect(page.getByText('Putzmittel')).toBeVisible();
		await expect(page.getByText(SOLO_TEXT)).toBeVisible();
	});

	test('the row shares the current link inside the tap and never creates one', async ({ page }) => {
		const readCalls = await strictBrowser(page);
		await mockEmptyLists(page, SOLO_BASE);
		// The WG's current link has three days left; a created link would be the fixture one.
		await page.route(`**${SOLO_BASE}/invites/current`, (route) =>
			route.fulfill({
				json: {
					invite: {
						id: OLD_INVITE_ID,
						url: `${new URL(route.request().url()).origin}/invite/old-invite-token-00001`,
						expiresAt: new Date(Date.now() + 3 * DAY_MS - 60_000).toISOString(),
					},
				},
			}),
		);
		const created = createdLinks(page, SOLO_BASE);
		await open(page, SOLO_WG.shareCode, '/shopping');
		const invite = page.getByRole('button', { name: 'Mitbewohner einladen', exact: true });
		const hint = page.getByText('Link geprüft. Tippe nochmal zum Kopieren.');
		for (const round of [1, 2]) {
			await invite.click();
			// The server check spent the tap: nothing went out, and the row asks for one more.
			await expect(hint).toBeVisible();
			expect(await readCalls()).toHaveLength(round - 1);
			await invite.click();
			await expect.poll(async () => (await readCalls()).length).toBe(round);
		}
		for (const call of await readCalls()) {
			expect(call).toMatchObject({ via: 'copy', inClick: true });
			expect(call.text).toContain('/invite/old-invite-token-00001');
			expect(call.text).toContain('(Der Link gilt 3 Tage.)');
		}
		expect(created).toEqual([]);
	});
});

test.describe('Start page', () => {
	skipUnlessFixtures();

	test.beforeEach(async ({ page }) => {
		await setupMember(page);
	});

	test('a solo WG gets the invite row on its start page, in sight on a small phone', async ({
		page,
	}) => {
		await page.setViewportSize({ width: 320, height: 568 });
		await mockEmptyLists(page, SOLO_BASE);
		await open(page, SOLO_WG.shareCode);
		await expect(page.getByText(SOLO_TEXT)).toBeVisible();
		await expect(inviteButton(page)).toBeEnabled();
		await expect(inviteButton(page)).toBeInViewport({ ratio: 1 });
		// One way to invite, and the first steps of the flat next to it.
		await expect(page.getByText('Hol deine WG dazu')).toHaveCount(0);
		await expect(page.getByRole('heading', { name: 'So fangt ihr an' })).toBeVisible();
	});

	test('a solo WG whose invite expired gets a working link above the fold', async ({ page }) => {
		await page.setViewportSize({ width: 375, height: 667 });
		await page.addInitScript(() => {
			const written: string[] = [];
			(window as unknown as { __copied: string[] }).__copied = written;
			// No Web Share API: the row copies the invitation.
			Object.defineProperty(navigator, 'share', { value: undefined, configurable: true });
			Object.defineProperty(navigator, 'clipboard', {
				value: { writeText: async (text: string) => void written.push(text) },
				configurable: true,
			});
		});
		await mockEmptyLists(page, SOLO_BASE);
		const opened = page.waitForRequest(
			(req) => req.method() === 'POST' && req.url().endsWith(`${SOLO_BASE}/invites/current`),
		);
		await open(page, SOLO_WG.shareCode);
		await opened;

		await expect(inviteButton(page)).toBeInViewport({ ratio: 1 });
		await inviteButton(page).click();
		await expect(page.getByText('Einladungslink kopiert')).toBeVisible();
		const copied = await page.evaluate(
			() => (window as unknown as { __copied: string[] }).__copied,
		);
		expect(copied).toHaveLength(1);
		const url = /https?:\S+\/invite\/fixture-invite-token01/.exec(copied[0] ?? '')?.[0] ?? '';
		expect(url).not.toBe('');

		// The link opens the join page instead of the expired notice.
		await page.goto(new URL(url).pathname);
		await expect(page.getByText(E2E_EXISTING_WG.name).first()).toBeVisible({ timeout: 60_000 });
		await expect(page.getByText('abgelaufen')).toHaveCount(0);
	});

	for (const [label, expiresInMs] of [
		['expires', 1500],
		['is revoked', 14 * DAY_MS],
	] as const) {
		test(`a link that ${label} while the row is open is replaced before sharing`, async ({
			page,
		}) => {
			await page.addInitScript(() => {
				const written: string[] = [];
				(window as unknown as { __copied: string[] }).__copied = written;
				Object.defineProperty(navigator, 'share', { value: undefined, configurable: true });
				Object.defineProperty(navigator, 'clipboard', {
					value: { writeText: async (text: string) => void written.push(text) },
					configurable: true,
				});
			});
			await mockEmptyLists(page, SOLO_BASE);
			// The first answer is the old link; it dies while the page stays open, so the server's
			// next answer is the fresh fixture link.
			let calls = 0;
			await page.route(`**${SOLO_BASE}/invites/current`, (route) => {
				calls++;
				if (calls > 1) return route.fallback();
				return route.fulfill({
					json: {
						invite: {
							id: '1f0c4b5e-2a3d-4e6f-8a9b-0c1d2e3f4a5b',
							url: `${new URL(route.request().url()).origin}/invite/old-invite-token-00001`,
							expiresAt: new Date(Date.now() + expiresInMs).toISOString(),
						},
					},
				});
			});
			let replaced = false;
			page.on('requestfinished', (request) => {
				if (calls > 1 && request.url().endsWith(`${SOLO_BASE}/invites/current`)) replaced = true;
			});
			await open(page, SOLO_WG.shareCode);
			await expect(inviteButton(page)).toBeEnabled();
			if (expiresInMs >= DAY_MS) {
				// Revoked elsewhere: the row asks again once the tab is back in front.
				await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
			}
			// At its expiry the row fetches the replacement on its own.
			await expect.poll(() => replaced).toBe(true);
			await inviteButton(page).click();
			const readCopied = () =>
				page.evaluate(() => (window as unknown as { __copied: string[] }).__copied);
			await expect.poll(async () => (await readCopied()).length).toBe(1);
			const copied = await readCopied();
			expect(copied[0]).toContain('/invite/fixture-invite-token01');
			expect(copied[0]).not.toContain('old-invite-token');
		});
	}

	test('a link revoked between the taps is not shared while the live update hangs', async ({
		page,
	}) => {
		const readCalls = await strictBrowser(page);
		await mockEmptyLists(page, SOLO_BASE);
		let revoked = false;
		await page.route(`**${SOLO_BASE}/invites/current`, (route) => {
			if (revoked) return route.fallback();
			return route.fulfill({
				json: {
					invite: {
						id: OLD_INVITE_ID,
						url: `${new URL(route.request().url()).origin}/invite/old-invite-token-00001`,
						expiresAt: new Date(Date.now() + 14 * DAY_MS).toISOString(),
					},
				},
			});
		});
		// The live channel is up, then its long poll hangs: the revoke reaches the row only
		// through the tap's own check.
		let answered = false;
		await page.route(`**${SOLO_BASE}/changes*`, (route) => {
			if (answered) return new Promise(() => {});
			answered = true;
			return route.fulfill({ json: { data: '0', members: '0', chat: '0' } });
		});
		await open(page, SOLO_WG.shareCode);
		await expect(inviteButton(page)).toBeEnabled();
		await expect.poll(() => answered).toBe(true);
		const share = inviteButton(page);
		await share.click();
		await expect(page.getByText('Link geprüft. Tippe nochmal zum Kopieren.')).toBeVisible();
		revoked = true;
		await share.click();
		await expect(page.getByText('Neuer Link bereit. Tippe nochmal zum Teilen.')).toBeVisible();
		await page.waitForTimeout(500);
		const calls = await readCalls();
		expect(calls.filter((call) => call.text.includes('old-invite-token'))).toEqual([]);
	});

	test('a confirmed link revoked before the second tap is replaced by the live update', async ({
		page,
	}) => {
		const readCalls = await strictBrowser(page);
		await mockEmptyLists(page, SOLO_BASE);
		let revoked = false;
		await page.route(`**${SOLO_BASE}/invites/current`, (route) => {
			if (revoked) return route.fallback();
			return route.fulfill({
				json: {
					invite: {
						id: OLD_INVITE_ID,
						url: `${new URL(route.request().url()).origin}/invite/old-invite-token-00001`,
						expiresAt: new Date(Date.now() + 14 * DAY_MS).toISOString(),
					},
				},
			});
		});
		await page.route(`**${SOLO_BASE}/changes*`, (route) =>
			route.fulfill({ json: { data: revoked ? '1' : '0', members: '0', chat: '0' } }),
		);
		await open(page, SOLO_WG.shareCode);
		await expect(inviteButton(page)).toBeEnabled();
		await inviteButton(page).click();
		await expect(page.getByText('Link geprüft. Tippe nochmal zum Kopieren.')).toBeVisible();
		const replaced = page.waitForResponse((r) => r.url().endsWith(`${SOLO_BASE}/invites/current`), {
			timeout: 2500,
		});
		revoked = true;
		// No reload, focus or visibility change: the live channel alone replaces the link.
		await replaced;
		expect(await readCalls()).toEqual([]);
		await inviteButton(page).click();
		await expect.poll(async () => (await readCalls()).length).toBe(1);
		expect((await readCalls())[0]?.text).toContain('/invite/fixture-invite-token01');
	});

	test('a confirmed link that expires before the second tap is not shared', async ({ page }) => {
		const readCalls = await strictBrowser(page);
		await mockEmptyLists(page, SOLO_BASE);
		// The load and the first tap's check see the old link; the replacement is slow to arrive.
		let calls = 0;
		let expiresAt = 0;
		await page.route(`**${SOLO_BASE}/invites/current`, async (route) => {
			calls++;
			if (calls > 2) {
				await new Promise((resolve) => setTimeout(resolve, 4000));
				return route.fallback();
			}
			if (!expiresAt) expiresAt = Date.now() + 6000;
			return route.fulfill({
				json: {
					invite: {
						id: '1f0c4b5e-2a3d-4e6f-8a9b-0c1d2e3f4a5b',
						url: `${new URL(route.request().url()).origin}/invite/old-invite-token-00001`,
						expiresAt: new Date(expiresAt).toISOString(),
					},
				},
			});
		});
		await open(page, SOLO_WG.shareCode);
		await expect(inviteButton(page)).toBeEnabled();
		const share = inviteButton(page);
		await share.click();
		await expect(page.getByText('Link geprüft. Tippe nochmal zum Kopieren.')).toBeVisible();
		await page.waitForFunction((at) => Date.now() > at, expiresAt);
		await share.click({ force: true });
		await page.waitForTimeout(500);
		expect(await readCalls()).toEqual([]);
	});

	test('a link revoked after the last refresh is never shared', async ({ page }) => {
		await page.addInitScript(() => {
			const written: string[] = [];
			(window as unknown as { __copied: string[] }).__copied = written;
			Object.defineProperty(navigator, 'share', { value: undefined, configurable: true });
			Object.defineProperty(navigator, 'clipboard', {
				value: { writeText: async (text: string) => void written.push(text) },
				configurable: true,
			});
		});
		await mockEmptyLists(page, SOLO_BASE);
		// The row loads the old link; it is revoked on the server, and no refresh runs before the tap.
		let calls = 0;
		await page.route(`**${SOLO_BASE}/invites/current`, (route) => {
			calls++;
			if (calls > 1) return route.fallback();
			return route.fulfill({
				json: {
					invite: {
						id: '1f0c4b5e-2a3d-4e6f-8a9b-0c1d2e3f4a5b',
						url: `${new URL(route.request().url()).origin}/invite/old-invite-token-00001`,
						expiresAt: new Date(Date.now() + 14 * DAY_MS).toISOString(),
					},
				},
			});
		});
		await open(page, SOLO_WG.shareCode);
		await expect(inviteButton(page)).toBeEnabled();
		const copy = inviteButton(page);
		await copy.click();
		await expect(page.getByText('Neuer Link bereit. Tippe nochmal zum Teilen.')).toBeVisible();
		const readCopied = () =>
			page.evaluate(() => (window as unknown as { __copied: string[] }).__copied);
		expect(await readCopied()).toEqual([]);
		await copy.click();
		await expect.poll(async () => (await readCopied()).length).toBe(1);
		expect((await readCopied())[0]).toContain('/invite/fixture-invite-token01');
	});

	test('a failed copy says so on screen', async ({ page }) => {
		await page.addInitScript(() => {
			Object.defineProperty(navigator, 'share', { value: undefined, configurable: true });
			Object.defineProperty(navigator, 'clipboard', {
				value: { writeText: async () => Promise.reject(new Error('denied')) },
				configurable: true,
			});
			document.execCommand = () => false;
		});
		await mockEmptyLists(page, SOLO_BASE);
		await open(page, SOLO_WG.shareCode);
		await inviteButton(page).click();
		const notice = page.getByText('Teilen fehlgeschlagen');
		await expect(notice).toBeVisible();
		// Not just the screen-reader announcement: a real line of text in the row.
		expect((await notice.boundingBox())?.width ?? 0).toBeGreaterThan(20);
	});

	for (const event of ['visibilitychange', 'focus'] as const) {
		test(`a join noticed on ${event} swaps the row for the welcome`, async ({ page }) => {
			await mockEmptyLists(page, SOLO_BASE);
			let joined = false;
			await page.route(`**${SOLO_BASE}/invites/current`, (route) =>
				joined ? route.fulfill({ json: { invite: null } }) : route.fallback(),
			);
			await page.route(`**${SOLO_BASE}/members`, (route) =>
				route.fulfill({
					json: {
						members: [
							{ id: SOLO_WG.memberId, name: 'Smoke Tester', color: null, active: true },
							...(joined
								? [
										{
											id: '0ab8c8f2-5d03-4a84-aadc-4c5d7e8abf55',
											name: 'Mina',
											color: null,
											active: true,
										},
									]
								: []),
						],
						viewerIsAdmin: true,
					},
				}),
			);
			await open(page, SOLO_WG.shareCode);
			await expect(inviteButton(page)).toBeVisible();
			joined = true;
			await page.evaluate(
				(name) => (name === 'focus' ? window : document).dispatchEvent(new Event(name)),
				event,
			);
			await expect(
				page.getByText('Mina ist dabei. Startet mit der ersten Ausgabe oder dem Einkauf.'),
			).toBeVisible();
			await expect(inviteButton(page)).toHaveCount(0);
		});
	}

	test('a join without a push removes the open row within seconds', async ({ page }) => {
		await mockEmptyLists(page, SOLO_BASE);
		let joined = false;
		await page.route(`**${SOLO_BASE}/invites/current`, (route) =>
			joined ? route.fulfill({ json: { invite: null } }) : route.fallback(),
		);
		await mockRoster(page, () => joined);
		await page.route(`**${SOLO_BASE}/changes*`, (route) =>
			route.fulfill({ json: { data: '0', members: joined ? '1' : '0', chat: '0' } }),
		);
		await open(page, SOLO_WG.shareCode);
		await expect(inviteButton(page)).toBeVisible();
		// Mina joins on her phone; this tab neither reloads nor changes visibility or focus.
		joined = true;
		await expect(inviteButton(page)).toHaveCount(0, { timeout: 2500 });
		await expect(
			page.getByText('Mina ist dabei. Startet mit der ersten Ausgabe oder dem Einkauf.'),
		).toBeVisible();
	});

	test('a join without a push removes the row in an idle tab', async ({ page }) => {
		await page.clock.install();
		await mockEmptyLists(page, SOLO_BASE);
		let joined = false;
		await page.route(`**${SOLO_BASE}/invites/current`, (route) =>
			joined ? route.fulfill({ json: { invite: null } }) : route.fallback(),
		);
		await page.route(`**${SOLO_BASE}/members`, (route) =>
			route.fulfill({
				json: {
					members: [
						{ id: SOLO_WG.memberId, name: 'Smoke Tester', color: null, active: true },
						...(joined
							? [
									{
										id: '0ab8c8f2-5d03-4a84-aadc-4c5d7e8abf55',
										name: 'Mina',
										color: null,
										active: true,
									},
								]
							: []),
					],
					viewerIsAdmin: true,
				},
			}),
		);
		// The roster version moves with the join, as the database trigger does.
		await page.route(`**${SOLO_BASE}/changes*`, (route) =>
			route.fulfill({ json: { data: '0', members: joined ? '1' : '0', chat: '0' } }),
		);
		await open(page, SOLO_WG.shareCode);
		await expect(inviteButton(page)).toBeVisible();
		// Nobody touches the tab: the list polls have gone idle by the time Mina joins.
		await page.clock.fastForward('06:00');
		joined = true;
		await page.clock.runFor(60_000);
		await expect(
			page.getByText('Mina ist dabei. Startet mit der ersten Ausgabe oder dem Einkauf.'),
		).toBeVisible();
		await expect(inviteButton(page)).toHaveCount(0);
	});

	test('the row gives way once a second member has joined', async ({ page }) => {
		await mockEmptyLists(page, SOLO_BASE);
		await page.route(`**${SOLO_BASE}/invites/current`, (route) =>
			route.fulfill({ json: { invite: null } }),
		);
		await page.route(`**${SOLO_BASE}/members`, (route) =>
			route.fulfill({
				json: {
					members: [
						{ id: SOLO_WG.memberId, name: 'Smoke Tester', color: null, active: true },
						{ id: '0ab8c8f2-5d03-4a84-aadc-4c5d7e8abf55', name: 'Mina', color: null, active: true },
					],
					viewerIsAdmin: true,
				},
			}),
		);
		await open(page, SOLO_WG.shareCode);
		await expect(
			page.getByText('Mina ist dabei. Startet mit der ersten Ausgabe oder dem Einkauf.'),
		).toBeVisible();
		await expect(inviteButton(page)).toHaveCount(0);
	});

	test('a join pushed to the solo member removes the row without a reload', async ({
		page,
		browserName,
	}) => {
		test.skip(
			browserName !== 'chromium',
			'Delivers the push through a CDP session, which only Chromium offers.',
		);
		await page.context().grantPermissions(['notifications']);
		await mockEmptyLists(page, SOLO_BASE);
		let joined = false;
		await page.route(`**${SOLO_BASE}/members`, (route) =>
			route.fulfill({
				json: {
					members: [
						{ id: SOLO_WG.memberId, name: 'Smoke Tester', color: null, active: true },
						...(joined
							? [
									{
										id: '0ab8c8f2-5d03-4a84-aadc-4c5d7e8abf55',
										name: 'Mina',
										color: null,
										active: true,
									},
								]
							: []),
					],
					viewerIsAdmin: true,
				},
			}),
		);
		// The WG tab's change poll reports the moved roster version once Mina is in.
		await page.route(`**${SOLO_BASE}/changes*`, (route) =>
			route.fulfill({ json: { data: '0', members: joined ? '1' : '0', chat: '0' } }),
		);
		const cdp = await page.context().newCDPSession(page);
		const registrations: string[] = [];
		cdp.on('ServiceWorker.workerRegistrationUpdated', (event) => {
			for (const registration of event.registrations)
				registrations.push(registration.registrationId);
		});
		await cdp.send('ServiceWorker.enable');
		await open(page, SOLO_WG.shareCode);
		await expect(inviteButton(page)).toBeVisible();
		await expect
			.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker?.controller)), {
				timeout: 20_000,
			})
			.toBe(true);

		// Mina joins elsewhere; the server pushes "member.joined" to the solo member.
		joined = true;
		await cdp.send('ServiceWorker.deliverPushMessage', {
			origin: new URL(page.url()).origin,
			registrationId: registrations.at(-1) ?? '',
			data: JSON.stringify({ title: 'Mina ist dabei', body: 'Smoke Test WG', url: '/' }),
		});
		// Well before the 30-second members poll.
		await expect(inviteButton(page)).toHaveCount(0, { timeout: 5000 });
		await expect(
			page.getByText('Mina ist dabei. Startet mit der ersten Ausgabe oder dem Einkauf.'),
		).toBeVisible();
	});

	test('with a flatmate the welcome names them and leads to the first entry', async ({ page }) => {
		// A time of day, as earlier versions stored it for a flat with one member, does not hide it.
		await page.addInitScript(
			(key) => {
				if (localStorage.getItem(key) === null) localStorage.setItem(key, String(Date.now()));
			},
			`manawg:start-welcome-dismissed:${E2E_EXISTING_WG.id}:${FIXTURE_WG.memberId}`,
		);
		await mockEmptyLists(page, DUO_BASE);
		await open(page, FIXTURE_WG.shareCode);
		await expect(
			page.getByText('Mina ist dabei. Startet mit der ersten Ausgabe oder dem Einkauf.'),
		).toBeVisible();
		await expect(
			page.getByRole('link', { name: 'Ausgabe eintragen', exact: true }),
		).toHaveAttribute('href', `/wg/${FIXTURE_WG.shareCode}/expenses?new=1`);
		await expect(page.getByRole('link', { name: /^Mitbewohner einladen/ })).toHaveAttribute(
			'href',
			`/wg/${FIXTURE_WG.shareCode}/settings#access`,
		);

		await page.getByRole('button', { name: 'Ausblenden', exact: true }).click();
		await expect(page.getByText('Eure WG ist bereit')).toHaveCount(0);
		await page.reload();
		await dismissOnboarding(page);
		await expect(page.getByRole('heading', { name: 'So fangt ihr an' })).toBeVisible();
		await expect(page.getByText('Eure WG ist bereit')).toHaveCount(0);
	});
});
