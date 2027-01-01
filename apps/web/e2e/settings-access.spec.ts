// Settings access/admin, data summary, legal links, pending switches and header focus.
// Why: Every page must stay reachable and readable at 320px / 200% text, and no quick tap on a switch may get lost.

import { expect, type Page, test } from '@playwright/test';
import {
	dismissOnboarding,
	FIXTURE_WG,
	inMinimalMatrix,
	mockNoWgs,
	navigateToFeature,
	setupMember,
	skipUnlessDbDown,
	skipUnlessFixtures,
	unfoldDangerZone,
} from './support/helpers';

test.describe('settings access responsive', () => {
	skipUnlessFixtures();

	async function mockMemberRole(page: Page, viewerIsAdmin: () => boolean): Promise<void> {
		await page.route(`**/api/wg/${FIXTURE_WG.shareCode}/members`, async (route) => {
			if (route.request().method() !== 'GET') return route.continue();
			return route.fulfill({
				json: {
					members: [
						{ id: FIXTURE_WG.memberId, name: FIXTURE_WG.memberName, active: true },
						{ id: 'fixture-other-member', name: 'Mira', active: true },
					],
					viewerIsAdmin: viewerIsAdmin(),
				},
			});
		});
	}

	/** The person's sheet, opened from their face on the first page of the settings. */
	async function openFlatmate(page: Page, name: string): Promise<void> {
		await page.getByRole('link', { name: 'Zurück zu Einstellungen' }).click();
		await page
			.getByRole('list', { name: 'Wer hier wohnt' })
			.getByRole('button', { name, exact: true })
			.click();
		await expect(page.getByRole('dialog', { name })).toBeVisible();
	}

	test('coming back from linking a Google account of somebody else says so once', async ({
		page,
	}) => {
		await setupMember(page);
		await page.goto(`/wg/${FIXTURE_WG.shareCode}/settings?error=link_taken#access`);
		await expect(page.getByText(/Google-Konto.*ManaWG-Konto/)).toBeVisible();
		await expect(page).not.toHaveURL(/error=/);
	});

	test('WG access controls match admin permissions and explain deactivation accurately', async ({
		page,
	}) => {
		await setupMember(page);
		let viewerIsAdmin = false;
		await mockMemberRole(page, () => viewerIsAdmin);
		await navigateToFeature(page, `/wg/${FIXTURE_WG.shareCode}/settings#access`);

		const newInvite = page.getByRole('button', { name: 'Einladen', exact: true });
		const deleteWg = page.getByRole('button', { name: 'Komplette WG für alle löschen' });
		const leaveWg = page.getByRole('button', { name: 'WG verlassen', exact: true });
		// Any member may invite and leave; the admin-only actions are not even offered.
		await expect(newInvite).toBeEnabled();
		await unfoldDangerZone(page);
		await expect(leaveWg).toBeEnabled();
		await expect(deleteWg).toHaveCount(0);
		await openFlatmate(page, 'Mira');
		await expect(page.getByRole('button', { name: 'Weitere Aktionen: Mira' })).toHaveCount(0);
		await expect(page.getByRole('button', { name: 'Admin übergeben: Mira' })).toHaveCount(0);
		await page.keyboard.press('Escape');
		await expect(page.getByRole('button', { name: 'Mira', exact: true })).toBeFocused();

		viewerIsAdmin = true;
		await page.getByRole('link', { name: 'Zugang', exact: true }).click();
		await page.reload();
		await unfoldDangerZone(page);
		await expect(deleteWg).toBeEnabled();
		await expect(leaveWg).toHaveCount(0);
		await expect(page.getByText('Übergib zuerst die Admin-Rolle', { exact: false })).toBeVisible();

		await openFlatmate(page, 'Mira');
		await page.getByRole('button', { name: 'Weitere Aktionen: Mira' }).click();
		await page.getByRole('menuitem', { name: 'Als ausgezogen markieren', exact: true }).click();
		await expect(
			page.getByText(
				'Mira kommt dann nicht mehr in die WG. Verlauf und offene Beträge bleiben. Ein Admin kann das später rückgängig machen.',
			),
		).toBeVisible();
		await expect(page.getByText(/behält aber Zugriff auf dieses Gerät/)).toHaveCount(0);
	});

	test('confirmed WG deletion navigates away from a fresh settings visit', async ({ page }) => {
		await setupMember(page);
		await mockMemberRole(page, () => true);
		await page.route('**/api/wg/mine', (route) => route.fulfill({ json: { wgs: [] } }));
		await page.route(`**/api/wg/${FIXTURE_WG.shareCode}`, (route) =>
			route.request().method() === 'DELETE'
				? route.fulfill({ json: { ok: true } })
				: route.continue(),
		);
		await navigateToFeature(page, `/wg/${FIXTURE_WG.shareCode}/settings#access`);
		await unfoldDangerZone(page);
		await page.getByRole('button', { name: 'Komplette WG für alle löschen', exact: true }).click();
		await page.getByLabel('WG-Code', { exact: true }).fill(FIXTURE_WG.shareCode);
		await page.getByRole('button', { name: 'WG löschen', exact: true }).click();
		await expect(page).toHaveURL('/?deleted=1');
	});

	test('normal logout succeeds after removing its own account marker', async ({ page }) => {
		await setupMember(page);
		await page.route('**/api/wg/mine', (route) => route.fulfill({ json: { wgs: [] } }));
		await page.route('**/api/auth/sign-out', (route) => route.fulfill({ json: { ok: true } }));
		await navigateToFeature(page, `/wg/${FIXTURE_WG.shareCode}/settings#access`);
		await expect
			.poll(() => page.evaluate(() => localStorage.getItem('manawg_account')))
			.not.toBeNull();
		await page.getByRole('button', { name: 'Abmelden', exact: true }).click();
		await expect(page).toHaveURL('/');
		expect(await page.evaluate(() => localStorage.getItem('manawg_account'))).toBeNull();
	});

	test('admin_required explains why an admin cannot leave the WG', async ({ page }) => {
		await setupMember(page);
		await mockMemberRole(page, () => false);
		let patchRequests = 0;
		await page.route(
			`**/api/wg/${FIXTURE_WG.shareCode}/members/${FIXTURE_WG.memberId}`,
			async (route) => {
				if (route.request().method() === 'GET')
					return route.fulfill({ json: { openBalances: [] } });
				if (route.request().method() === 'PATCH') {
					patchRequests += 1;
					return route.fulfill({
						status: 403,
						json: { code: 'admin_required', error: 'admin_required' },
					});
				}
				return route.continue();
			},
		);
		await navigateToFeature(page, `/wg/${FIXTURE_WG.shareCode}/settings#access`);

		await unfoldDangerZone(page);
		await page.getByRole('button', { name: 'WG verlassen', exact: true }).click();
		const confirmLeave = page.getByRole('button', {
			name: 'Verlassen: WG verlassen',
		});
		await expect(confirmLeave).toBeEnabled();
		await confirmLeave.click();
		await expect.poll(() => patchRequests).toBe(1);
		await expect(
			page.getByText(
				'Übergib zuerst die Admin-Rolle, dann kannst du die WG verlassen. Nur dieses Gerät abmelden geht oben mit „Abmelden“.',
			),
		).toBeVisible();
		await expect(page.getByText(/Bitte erneut versuchen/)).toHaveCount(0);
	});

	test('admin can hand over the admin role after a confirmation', async ({ page }) => {
		await setupMember(page);
		await mockMemberRole(page, () => true);
		let transfers = 0;
		await page.route(
			`**/api/wg/${FIXTURE_WG.shareCode}/members/fixture-other-member/admin`,
			async (route) => {
				transfers += 1;
				return route.fulfill({ json: { member: { id: 'fixture-other-member', name: 'Mira' } } });
			},
		);
		await navigateToFeature(page, `/wg/${FIXTURE_WG.shareCode}/settings#access`);

		await openFlatmate(page, 'Mira');
		await page.getByRole('button', { name: 'Admin übergeben: Mira' }).click();
		await expect(page.getByText('Mira wird Admin dieser WG.')).toBeVisible();
		await page.getByRole('button', { name: 'Übergeben', exact: true }).click();
		await expect.poll(() => transfers).toBe(1);
		await expect(page.getByText(/Mira ist jetzt Admin/)).toBeVisible();
	});
});

test.describe('settings data summary responsive', () => {
	skipUnlessFixtures();

	const width = 320;
	for (const colorScheme of ['light', 'dark'] as const) {
		for (const textScale of ['normal', '32px'] as const) {
			if (!inMinimalMatrix({ width, dark: colorScheme === 'dark', large: textScale !== 'normal' }))
				continue;
			test(`export summary fits ${width}px ${colorScheme} ${textScale}`, async ({ page }) => {
				await page.setViewportSize({ width, height: 844 });
				await page.emulateMedia({ colorScheme });
				await setupMember(page);
				await navigateToFeature(page, `/wg/${FIXTURE_WG.shareCode}/settings#data`);
				await expect(page.getByRole('heading', { name: 'Datenexport' })).toBeVisible({
					timeout: 30_000,
				});

				if (textScale === '32px') {
					await page.evaluate(() => {
						document.documentElement.style.fontSize = '200%';
					});
				}

				await page.getByRole('button', { name: /^Einzeln als CSV/ }).click();
				for (const name of ['Ausgaben', 'Abwesenheiten']) {
					const tile = page.getByRole('button', { name: `${name} als CSV exportieren` });
					await tile.scrollIntoViewIfNeeded();
					const box = await tile.boundingBox();
					if (!box) throw new Error(`${name} has no layout box`);
					expect(box.x).toBeGreaterThanOrEqual(-1);
					expect(box.x + box.width).toBeLessThanOrEqual(width + 1);
					expect(
						await tile.evaluate((element) => element.scrollWidth - element.clientWidth),
					).toBeLessThanOrEqual(1);
				}
				expect(
					await page.evaluate(
						() => document.documentElement.scrollWidth - document.documentElement.clientWidth,
					),
				).toBeLessThanOrEqual(0);
				if (colorScheme === 'dark' && textScale === '32px') {
					await page.screenshot({
						path: test.info().outputPath('export-summary-320-dark-32.png'),
					});
				}
			});
		}
	}
});

test.describe('settings legal links responsive', () => {
	skipUnlessFixtures();

	test('legal links fit at 320px with normal and 200% text sizes', async ({
		page,
		browserName,
	}) => {
		await page.setViewportSize({ width: 320, height: 760 });
		await page.emulateMedia({ colorScheme: 'light' });
		await setupMember(page);
		await navigateToFeature(page, `/wg/${FIXTURE_WG.shareCode}/settings`);
		await page.getByRole('link', { name: 'Daten', exact: true }).click();

		const privacyLink = page.getByRole('link', {
			name: 'Datenschutz (öffnet in neuem Tab)',
			exact: true,
		});
		await expect(privacyLink).toBeVisible();
		const label = privacyLink.locator(':scope > span');

		const width = 320;
		for (const fontSize of [16, 32]) {
			for (const colorScheme of ['light', 'dark'] as const) {
				await page.setViewportSize({ width, height: 760 });
				await page.emulateMedia({ colorScheme });
				await page.locator('html').evaluate((html, size) => {
					html.style.setProperty('font-size', `${size}px`, 'important');
				}, fontSize);

				await expect(page.locator('html')).toHaveCSS('font-size', `${fontSize}px`);
				if (colorScheme === 'dark') {
					await expect(page.locator('html')).toHaveClass(/dark/);
				} else {
					await expect(page.locator('html')).not.toHaveClass(/dark/);
				}

				const geometry = await privacyLink.evaluate((link) => {
					const anchor = link.getBoundingClientRect();
					return {
						anchor: {
							x: anchor.x,
							right: anchor.right,
							height: anchor.height,
							clientWidth: link.clientWidth,
							scrollWidth: link.scrollWidth,
						},
					};
				});
				const labelBox = await label.boundingBox();
				if (!labelBox) throw new Error('Legal link label has no layout box');
				expect(geometry.anchor.x).toBeGreaterThanOrEqual(0);
				expect(geometry.anchor.right).toBeLessThanOrEqual(width);
				expect(geometry.anchor.height).toBeGreaterThanOrEqual(44);
				expect(geometry.anchor.scrollWidth).toBeLessThanOrEqual(geometry.anchor.clientWidth);
				expect(labelBox.x).toBeGreaterThanOrEqual(geometry.anchor.x);
				expect(labelBox.x + labelBox.width).toBeLessThanOrEqual(geometry.anchor.right);

				if (fontSize === 32 && colorScheme === 'dark') {
					await page.evaluate(() => {
						if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
					});
					let reachedByKeyboard = false;
					if (browserName === 'webkit') {
						// WebKit's native Tab traversal skips links without Full Keyboard Access.
						await page.keyboard.press('Tab');
						await privacyLink.focus();
						reachedByKeyboard = true;
					}
					for (let tab = 0; tab < 40 && !reachedByKeyboard; tab += 1) {
						await page.keyboard.press('Tab');
						if (await privacyLink.evaluate((link) => document.activeElement === link)) {
							reachedByKeyboard = true;
							break;
						}
					}
					expect(reachedByKeyboard).toBe(true);
					await expect(privacyLink).toBeFocused();
					const focusStyle = await privacyLink.evaluate((link) => ({
						isVisibleFocus: link.matches(':focus-visible'),
						boxShadow: getComputedStyle(link).boxShadow,
					}));
					expect(focusStyle.isVisibleFocus).toBe(true);
					expect(focusStyle.boxShadow).not.toBe('none');
				}
			}
		}
	});
});

test.describe('settings pending switches', () => {
	skipUnlessFixtures();

	test('quick taps on several switches are saved in order and only a failed one springs back', async ({
		page,
	}) => {
		await setupMember(page);
		const status = {
			pushOptIn: false,
			pushConfigured: true,
			notifyAnnouncements: true,
			notifyChores: true,
			notifyExpenses: true,
			notifyReminders: true,
			notifyShopping: true,
			notifyInventory: true,
			notifyChat: true,
			notifyChatLevel: 'all',
			choreReminderLeadDays: 0,
			notifyEvents: true,
			notifyStatementEmail: true,
			quietStartHour: null,
			quietEndHour: null,
		};
		let releaseSave = () => {};
		const saveGate = new Promise<void>((resolve) => {
			releaseSave = resolve;
		});
		const patches: unknown[] = [];
		await page.route(`**/api/wg/${FIXTURE_WG.shareCode}/notifications`, async (route) => {
			if (route.request().method() !== 'PATCH') return route.fulfill({ json: status });
			const patch = route.request().postDataJSON();
			patches.push(patch);
			await saveGate;
			return 'notifyInventory' in patch
				? route.fulfill({ status: 500, json: { error: 'server_error' } })
				: route.fulfill({ json: { ok: true } });
		});
		await navigateToFeature(page, `/wg/${FIXTURE_WG.shareCode}/settings#notifications`);
		await page.getByRole('button', { name: 'Themen und Ruhezeit' }).click();
		const topic = (name: string) => page.getByRole('switch', { name, exact: true });
		const chores = topic('Putzplan');
		const expenses = topic('Ausgaben');
		const supplies = topic('Vorräte');
		const calendar = topic('Kalender');
		await expect(chores).toBeEnabled();
		// Regression: the switch's <button> must declare type="button" (via nativeButton),
		// otherwise it defaults to type="submit" and submits any enclosing <form>.
		await expect(chores).toHaveAttribute('type', 'button');
		await chores.click();
		// A quick tap still plays the liquid-glass lift before the thumb settles.
		await expect(chores.locator('[data-slot="switch-thumb"]')).toHaveAttribute('data-pressed', '');
		try {
			await expect.poll(() => patches.length).toBe(1);
			// The first save is still on its way: every other switch keeps working and turns at once.
			for (const next of [supplies, expenses]) {
				await expect(next).toBeEnabled();
				await next.click();
				await expect(next).not.toBeChecked();
			}
			await expect(chores).not.toBeChecked();
			// One request at a time, so the last tap also wins on the server.
			expect(patches).toEqual([{ notifyChores: false }]);
		} finally {
			releaseSave();
		}
		await expect
			.poll(() => patches)
			.toEqual([{ notifyChores: false }, { notifyInventory: false }, { notifyExpenses: false }]);
		await expect(
			page.getByText('Benachrichtigungen konnten nicht gespeichert werden'),
		).toBeVisible();
		await expect(supplies).toBeChecked();
		await expect(chores).not.toBeChecked();
		await expect(expenses).not.toBeChecked();
		await expect(chores.locator('[data-slot="switch-thumb"]')).not.toHaveAttribute('data-pressed');
		// iOS 26 geometry: checked thumb 2.5px inside the right edge, vertically centred.
		const [button, thumb] = await Promise.all([
			calendar.boundingBox(),
			calendar.locator('[data-slot="switch-thumb"]').boundingBox(),
		]);
		if (!button || !thumb) throw new Error('switch not rendered');
		expect(button.x + button.width - (thumb.x + thumb.width)).toBeCloseTo(2.5, 1);
		expect(button.y + button.height / 2 - (thumb.y + thumb.height / 2)).toBeCloseTo(0, 1);
	});
});

test.describe('settings header focus obscured', () => {
	skipUnlessFixtures();

	// WCAG 2.4.11: the sticky header with the back link must not cover content that gets
	// scrolled/focused into view right beneath it, e.g. when a user tabs backward (Shift+Tab).
	test('sticky settings header keeps focused content clear', async ({ page }) => {
		await page.setViewportSize({ width: 320, height: 640 });
		await page.emulateMedia({ reducedMotion: 'reduce' });
		await setupMember(page);
		await navigateToFeature(page, `/wg/${FIXTURE_WG.shareCode}/settings#access`);
		await dismissOnboarding(page);

		const target = page.getByRole('button', { name: 'Einladen', exact: true });
		await expect(target).toBeVisible();
		await page.waitForLoadState('networkidle');

		// Park the target right under the header: still inside the viewport, so
		// focus only scrolls it clear if scroll-padding marks the header as obscured.
		await target.evaluate((el) => window.scrollBy(0, el.getBoundingClientRect().top - 10));
		await target.focus();

		const headerBox = await page.getByRole('banner').boundingBox();
		const targetBox = await target.boundingBox();
		if (!headerBox || !targetBox) throw new Error('header or target not measurable');
		expect(targetBox.y).toBeGreaterThanOrEqual(headerBox.y + headerBox.height);
	});
});

test.describe('invite link copy', () => {
	test.describe('invite link copy feedback', () => {
		skipUnlessDbDown();

		test('announces a copied link without reporting that the invitation was shared', async ({
			page,
			browserName,
		}) => {
			test.skip(
				browserName === 'webkit',
				'WebKit rejects the clipboard-read and clipboard-write permission grants.',
			);
			const code = FIXTURE_WG.shareCode;
			const inviteUrl = 'http://localhost/invite/fixture-invite-token01';
			await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
			await page.addInitScript(() => window.localStorage.clear());
			await mockNoWgs(page);
			await page.route('**/api/wg', async (route) => {
				if (route.request().method() === 'POST') {
					await route.fulfill({
						json: {
							wg: { id: 'fixture', shareCode: code, name: 'Fixture WG' },
							creator: { id: 'fixture-user', name: 'Anna' },
						},
					});
					return;
				}
				await route.continue();
			});
			await page.route(`**/api/wg/${code}/invites`, (route) =>
				route.fulfill({
					json: { id: 'fixture-invite', url: inviteUrl, expiresAt: '2026-10-18T12:00:00.000Z' },
				}),
			);

			await page.goto('/login');
			await page.getByRole('button', { name: 'Neue WG erstellen', exact: true }).click();
			await page.getByLabel('WG-Name').fill('Fixture WG');
			await page.getByLabel('Dein Anzeigename').fill('Anna');
			await page.getByRole('button', { name: 'WG erstellen', exact: true }).click();

			const copyLinkButton = page.getByRole('button', {
				name: 'Einladungslink kopieren',
				exact: true,
			});
			await expect(copyLinkButton).toBeEnabled();
			await copyLinkButton.focus();
			await expect(copyLinkButton).toBeFocused();
			await page.keyboard.press('Enter');

			await expect(page.locator('#share-status-live')).toHaveText('Einladungslink wurde kopiert.');
			// The main send action keeps its idle label: the share sheet where there is one, WhatsApp otherwise.
			await expect(
				page
					.getByRole('button', { name: 'Mitbewohner einladen', exact: true })
					.or(page.getByRole('link', { name: /Per WhatsApp teilen/ })),
			).toBeVisible();
			await expect(page.getByText('Link kopiert', { exact: true })).toBeVisible();
			await expect(page.getByText('Einladung kopiert', { exact: true })).toHaveCount(0);
			expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(inviteUrl);
		});
	});
});
