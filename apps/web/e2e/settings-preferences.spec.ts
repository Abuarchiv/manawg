// Settings notifications, offline queue, theme, share card and invite code.
// Why: Every tab must stay reachable and readable at 320px / 200% text.

import { expect, test } from '@playwright/test';
import {
	FIXTURE_WG,
	inMinimalMatrix,
	navigateToFeature,
	setupMember,
	skipUnlessFixtures,
	unfoldDangerZone,
} from './support/helpers';

test.describe('settings notifications responsive', () => {
	skipUnlessFixtures();

	test('quiet-time controls stay within the settings card at mobile widths and 200% text', async ({
		page,
	}) => {
		test.setTimeout(120_000);
		const notificationStatus = {
			pushOptIn: false,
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
			quietStartHour: 22,
			quietEndHour: 7,
			pushConfigured: false,
		};
		await page.route(`**/api/wg/${FIXTURE_WG.shareCode}/notifications`, async (route) => {
			await route.fulfill({
				status: 200,
				contentType: 'application/json',
				body: JSON.stringify(
					route.request().method() === 'GET' ? notificationStatus : { ok: true },
				),
			});
		});
		await setupMember(page);
		await navigateToFeature(page, `/wg/${FIXTURE_WG.shareCode}/settings#notifications`);
		await expect(page.getByRole('heading', { name: 'Benachrichtigungen', level: 1 })).toBeAttached({
			timeout: 60_000,
		});

		const card = page.locator('#notification-settings');
		const startHour = page.getByRole('combobox', { name: 'Ruhezeit von' });
		const endHour = page.getByRole('combobox', { name: 'Ruhezeit bis' });
		const chatLevel = page.getByRole('combobox', { name: 'Chat', exact: true });
		const choreLead = page.getByRole('combobox', { name: 'Putzplan, Erinnern', exact: true });
		const quietSwitch = page
			.locator('#notification-settings')
			.getByRole('switch', { name: 'Ruhezeit', exact: true });
		await page.getByRole('button', { name: 'Themen und Ruhezeit' }).click({ timeout: 30_000 });
		await expect(startHour).toBeVisible();
		await expect(endHour).toBeVisible();
		await expect(quietSwitch).toBeVisible();
		await expect(chatLevel).toBeVisible();
		await expect(choreLead).toBeVisible();

		const overflows: string[] = [];
		for (const width of [320, 360, 390]) {
			await page.setViewportSize({ width, height: 720 });
			await expect.poll(() => page.evaluate(() => window.innerWidth)).toBe(width);
			for (const fontSize of ['16px', '32px']) {
				for (const dark of [false, true]) {
					await page.evaluate(
						({ fontSize: nextFontSize, dark: darkMode }) => {
							document.documentElement.style.fontSize = nextFontSize;
							document.documentElement.classList.toggle('dark', darkMode);
						},
						{ fontSize, dark },
					);
					expect(
						await page.locator('html').evaluate((element) => getComputedStyle(element).fontSize),
					).toBe(fontSize);
					const cardBox = await card.boundingBox();
					const startBox = await startHour.boundingBox();
					const selectBox = await endHour.boundingBox();
					const switchBox = await quietSwitch.boundingBox();
					const chatBox = await chatLevel.boundingBox();
					const leadBox = await choreLead.boundingBox();
					if (!cardBox || !startBox || !selectBox || !switchBox || !chatBox || !leadBox) {
						throw new Error('Expected the quiet-time controls to have layout boxes');
					}
					const cardRight = cardBox.x + cardBox.width;
					// A row reaches half a rem into the gutter, so its focus ring keeps clear of the words.
					const gutter = Number.parseFloat(fontSize) / 2 + 1;
					for (const [name, box] of [
						['Von', startBox],
						['Bis', selectBox],
						['Ruhezeit-Switch', switchBox],
						['Chat-Stufe', chatBox],
						['Putzplan-Erinnerung', leadBox],
					] as const) {
						if (box.x < cardBox.x - gutter || box.x + box.width > cardRight + gutter) {
							overflows.push(
								`${width}px / ${fontSize} / ${dark ? 'dark' : 'light'}: ${name} ${box.x.toFixed(1)}..${(box.x + box.width).toFixed(1)} outside ${cardBox.x.toFixed(1)}..${cardRight.toFixed(1)}`,
							);
						}
					}
					const pageOverflows = await page.evaluate(
						() => document.documentElement.scrollWidth > document.documentElement.clientWidth,
					);
					if (pageOverflows) {
						overflows.push(
							`${width}px / ${fontSize} / ${dark ? 'dark' : 'light'}: page scrolls horizontally`,
						);
					}
					for (const [name, label] of [
						['Chat-Stufe', card.getByText('Chat', { exact: true })],
						['Putzplan-Erinnerung', card.getByText('Putzplan', { exact: true })],
					] as const) {
						// The label stands above the choice, on one line and never cut.
						const lines = await label.evaluate((element) => {
							const range = document.createRange();
							range.selectNodeContents(element);
							return range.getClientRects().length;
						});
						if (lines !== 1) {
							overflows.push(
								`${width}px / ${fontSize} / ${dark ? 'dark' : 'light'}: ${name} label breaks into ${lines} lines`,
							);
						}
					}
					for (const hour of [startHour, endHour]) {
						const selectHeight = await hour.evaluate(
							(element) => element.getBoundingClientRect().height,
						);
						expect(selectHeight).toBeGreaterThanOrEqual(44);
					}
				}
			}
		}
		expect(overflows).toEqual([]);

		await page.setViewportSize({ width: 320, height: 720 });
		await page.evaluate(() => {
			document.documentElement.style.fontSize = '32px';
			document.documentElement.classList.remove('dark');
		});
		await expect(endHour).toBeEnabled();
		await endHour.focus();
		await expect(endHour).toBeFocused();
		await endHour.selectOption('8');
		await expect(endHour).toHaveValue('8');
	});

	test('the push switch re-reads the browser permission when the user returns to the page', async ({
		page,
	}) => {
		test.setTimeout(120_000);
		const notificationStatus = {
			pushOptIn: false,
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
			quietStartHour: 22,
			quietEndHour: 7,
			pushConfigured: true,
		};
		await page.route(`**/api/wg/${FIXTURE_WG.shareCode}/notifications`, async (route) => {
			await route.fulfill({
				status: 200,
				contentType: 'application/json',
				body: JSON.stringify(
					route.request().method() === 'GET' ? notificationStatus : { ok: true },
				),
			});
		});
		await page.addInitScript(() => {
			const state = window as unknown as { __perm: NotificationPermission };
			state.__perm = 'denied';
			Object.defineProperty(Notification, 'permission', { get: () => state.__perm });
		});
		await setupMember(page);
		await navigateToFeature(page, `/wg/${FIXTURE_WG.shareCode}/settings#notifications`);
		await expect(page.getByRole('heading', { name: 'Benachrichtigungen', level: 1 })).toBeAttached({
			timeout: 60_000,
		});

		const pushSwitch = page
			.locator('#notification-settings')
			.getByRole('switch', { name: 'Push auf diesem Gerät', exact: true });
		const blockedHint = page.getByText('Benachrichtigungen sind blockiert.');
		await expect(blockedHint).toBeVisible({ timeout: 30_000 });
		await expect(pushSwitch).toHaveCount(0);

		await page.evaluate(() => {
			(window as unknown as { __perm: NotificationPermission }).__perm = 'granted';
			window.dispatchEvent(new Event('focus'));
		});
		await expect(pushSwitch).toBeEnabled();
		await expect(blockedHint).toBeHidden();
	});

	test('a browser without push gets the reason instead of a switch, the topics stay', async ({
		page,
	}) => {
		test.setTimeout(120_000);
		const notificationStatus = {
			pushOptIn: false,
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
			quietStartHour: 22,
			quietEndHour: 7,
			pushConfigured: true,
		};
		await page.route(`**/api/wg/${FIXTURE_WG.shareCode}/notifications`, async (route) => {
			await route.fulfill({
				status: 200,
				contentType: 'application/json',
				body: JSON.stringify(
					route.request().method() === 'GET' ? notificationStatus : { ok: true },
				),
			});
		});
		await page.addInitScript(() => {
			delete (window as unknown as { PushManager?: unknown }).PushManager;
		});
		await setupMember(page);
		await navigateToFeature(page, `/wg/${FIXTURE_WG.shareCode}/settings#notifications`);
		await expect(page.getByRole('heading', { name: 'Benachrichtigungen', level: 1 })).toBeAttached({
			timeout: 60_000,
		});

		const settings = page.locator('#notification-settings');
		// An iPhone browser has no push either, but there the way out is the home screen.
		await expect(page.locator('#notification-push-hint')).toContainText(
			/Dieser Browser unterstützt kein Push\.|wenn ManaWG auf dem Home-Bildschirm liegt\./,
			{ timeout: 30_000 },
		);
		await expect(settings.getByRole('switch', { name: 'Push auf diesem Gerät' })).toHaveCount(0);
		// They still apply to the other devices, one tap away.
		await settings.getByRole('button', { name: 'Themen und Ruhezeit' }).click();
		await expect(settings.getByRole('switch', { name: 'Einkäufe', exact: true })).toBeEnabled();
	});

	test('a browser the server no longer knows is registered again although another device is', async ({
		page,
	}) => {
		test.setTimeout(120_000);
		const endpoint = 'https://fcm.googleapis.com/fcm/send/this-browser';
		const registered = new Set<string>();
		await page.route(`**/api/wg/${FIXTURE_WG.shareCode}/notifications`, async (route) => {
			const request = route.request();
			if (request.method() === 'POST') registered.add(request.postDataJSON().endpoint);
			const asked = request.headers()['x-manawg-push-endpoint'];
			await route.fulfill({
				json:
					request.method() === 'GET'
						? {
								pushOptIn: true,
								...(asked ? { deviceRegistered: registered.has(asked) } : {}),
								notifyChatLevel: 'all',
								choreReminderLeadDays: 0,
								quietStartHour: null,
								quietEndHour: null,
								pushConfigured: true,
							}
						: { ok: true },
			});
		});
		await page.addInitScript((url) => {
			const subscription = {
				endpoint: url,
				toJSON: () => ({ endpoint: url, keys: { p256dh: 'p', auth: 'a' } }),
			};
			Object.defineProperty(navigator.serviceWorker, 'getRegistration', {
				value: async () => ({ pushManager: { getSubscription: async () => subscription } }),
			});
		}, endpoint);
		await setupMember(page);
		await navigateToFeature(page, `/wg/${FIXTURE_WG.shareCode}/settings#notifications`);
		await expect.poll(() => [...registered], { timeout: 60_000 }).toEqual([endpoint]);
		await expect(page.getByRole('switch', { name: 'Push auf diesem Gerät' })).toBeChecked();
	});
});

test.describe('settings offline queue responsive', () => {
	skipUnlessFixtures();

	const queuedAction = {
		id: `shopping:${FIXTURE_WG.shareCode}:responsive-test`,
		idempotencyKey: '11111111-1111-4111-8111-111111111111',
		type: 'shopping.create',
		wgId: FIXTURE_WG.id,
		shareCode: FIXTURE_WG.shareCode,
		memberId: FIXTURE_WG.memberId,
		createdAt: new Date().toISOString(),
		payload: { name: 'Milch', quantity: '1L' },
	};

	test('an entry that may be stored already leads to the flat, not to an edit', async ({
		page,
	}) => {
		await page.setViewportSize({ width: 320, height: 844 });
		await setupMember(page);
		await navigateToFeature(page, `/wg/${FIXTURE_WG.shareCode}/settings#data`);
		await expect(page.getByRole('heading', { name: 'Datenexport' })).toBeVisible();
		const section = page.getByRole('region', { name: 'Nicht gesendet' });
		// Nothing is waiting, so there is nothing to read about.
		await expect(section).toHaveCount(0);
		await page.evaluate((action) => {
			localStorage.setItem(
				'manawg:offline-actions',
				JSON.stringify([
					{
						...action,
						id: `announcement:${action.shareCode}:manual-review`,
						type: 'announcement.create',
						lastError: 'Vielleicht schon gespeichert.',
						lastErrorMessage: { key: 'offline.state.reviewRequired' },
						needsReview: 'server',
						payload: { content: 'Geänderter Beitrag', kind: 'info', imageUrl: null },
					},
				]),
			);
			window.dispatchEvent(new Event('manawg:offline-queue'));
		}, queuedAction);
		await expect(
			section.getByText(
				'Der Eintrag ist vielleicht schon gespeichert, deine letzte Änderung aber nicht.',
			),
		).toBeVisible();
		await expect(section.getByRole('button', { name: 'Jetzt senden' })).toHaveCount(0);
		await expect(
			section.getByRole('button', { name: 'Geänderter Beitrag: bearbeiten' }),
		).toHaveCount(0);
		await expect(
			section.getByRole('button', { name: 'Geänderter Beitrag: verwerfen' }),
		).toBeVisible();
		await section.getByRole('link', { name: 'Geänderter Beitrag: in der WG nachsehen' }).click();
		await expect(page).toHaveURL(new RegExp(`/wg/${FIXTURE_WG.shareCode}/pinboard$`));
	});

	const width = 320;
	for (const colorScheme of ['light', 'dark'] as const) {
		for (const textScale of ['normal', '32px'] as const) {
			if (!inMinimalMatrix({ width, dark: colorScheme === 'dark', large: textScale !== 'normal' }))
				continue;
			test(`offline retry fits ${width}px ${colorScheme} ${textScale}`, async ({ page }) => {
				await page.setViewportSize({ width, height: 844 });
				await page.emulateMedia({ colorScheme });
				await setupMember(page);
				await navigateToFeature(page, `/wg/${FIXTURE_WG.shareCode}/settings#data`);
				await expect(page.getByRole('heading', { name: 'Datenexport' })).toBeVisible({
					timeout: 30_000,
				});
				const html = page.locator('html');
				if (colorScheme === 'dark') await expect(html).toHaveClass(/dark/);
				else await expect(html).not.toHaveClass(/dark/);
				await page.evaluate((action) => {
					localStorage.setItem('manawg:offline-actions', JSON.stringify([action]));
					window.dispatchEvent(new Event('manawg:offline-queue'));
				}, queuedAction);

				if (textScale === '32px') {
					await page.evaluate(() => {
						document.documentElement.style.fontSize = '200%';
					});
					expect(await html.evaluate((element) => getComputedStyle(element).fontSize)).toBe('32px');
				}

				const section = page.getByRole('region', { name: 'Nicht gesendet' });
				const retry = section.getByRole('button', { name: 'Jetzt senden' });
				await expect(retry).toBeEnabled();
				for (const button of await section.getByRole('button').all()) {
					const box = await button.boundingBox();
					expect(box?.x).toBeGreaterThanOrEqual(-1);
					expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual(width + 1);
				}
				if (colorScheme === 'dark' && textScale === '32px') {
					await retry.scrollIntoViewIfNeeded();
					await page.screenshot({
						path: test.info().outputPath('offline-retry-320-dark-32.png'),
					});
				}
			});
		}
	}
});

test.describe('settings theme responsive', () => {
	skipUnlessFixtures();
	test.use({ viewport: { width: 320, height: 720 }, bypassCSP: true });

	test('all theme and language choices stay reachable at 320px with 200% text', async ({
		page,
	}) => {
		await setupMember(page);
		await navigateToFeature(page, `/wg/${FIXTURE_WG.shareCode}/settings`);
		const theme = page.getByRole('combobox', { name: 'Darstellung' });
		const language = page.getByRole('combobox', { name: 'Sprache' });
		await expect(theme).toHaveValue('system');
		await page.addStyleTag({ content: 'html { font-size: 200% !important; }' });
		expect(
			await page.locator('html').evaluate((element) => getComputedStyle(element).fontSize),
		).toBe('32px');
		// The rows to the other pages of the settings have to fit as well.
		const pages = page.getByRole('navigation', { name: 'Weitere Einstellungen' }).getByRole('link');
		await expect(pages).toHaveCount(3);
		for (const link of await pages.all()) {
			await link.scrollIntoViewIfNeeded();
			const box = await link.boundingBox();
			expect(box?.x).toBeGreaterThanOrEqual(0);
			expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual(320);
		}

		for (const choice of [theme, language]) {
			await expect(choice).toBeVisible();
			const box = await choice.boundingBox();
			if (!box) throw new Error(`${choice} has no layout box`);
			expect(box.x).toBeGreaterThanOrEqual(0);
			expect(box.x + box.width).toBeLessThanOrEqual(320);
		}
		for (const name of ['Hell', 'Dunkel', 'System']) {
			await theme.selectOption({ label: name });
			if (name === 'Dunkel') await expect(page.locator('html')).toHaveClass(/dark/);
			if (name === 'Hell') await expect(page.locator('html')).not.toHaveClass(/dark/);
		}
	});

	test('admin can rename the WG on the stage and sees API failures', async ({ page }) => {
		await setupMember(page);
		await page.route('**/api/wg/*/members', (route) =>
			route.fulfill({
				json: {
					members: [
						{
							id: FIXTURE_WG.memberId,
							name: FIXTURE_WG.memberName,
							color: '#6d5efc',
							active: true,
						},
					],
					viewerIsAdmin: true,
				},
			}),
		);
		let status = 500;
		let sentName: string | undefined;
		await page.route(`**/api/wg/${FIXTURE_WG.shareCode}`, (route) => {
			if (route.request().method() !== 'PATCH') return route.fallback();
			sentName = route.request().postDataJSON().name;
			return route.fulfill({ status, json: { wg: { name: sentName } } });
		});
		await navigateToFeature(page, `/wg/${FIXTURE_WG.shareCode}/settings`);
		const name = page.getByLabel('Name eurer WG');
		const save = page
			.locator('form')
			.filter({ has: name })
			.getByRole('button', { name: 'Speichern', exact: true });
		await expect(name).toHaveCount(0);
		await page.getByRole('button', { name: /WG umbenennen$/ }).click();
		await expect(name).toBeFocused();
		// Never an empty one.
		await name.fill('  ');
		await save.click();
		await expect(page.getByText('Gib einen Namen ein.')).toBeVisible();
		expect(sentName).toBeUndefined();
		await name.fill('  Neue WG ');
		await expect(page.getByText('Gib einen Namen ein.')).toHaveCount(0);
		await save.click();
		await expect(page.getByText(/nicht umbenannt werden/)).toBeVisible();
		await expect(name).toHaveValue('  Neue WG ');
		await expect(name).toBeFocused();
		status = 200;
		await name.press('Enter');
		await expect(page.getByText('WG-Name gespeichert.')).toBeVisible();
		expect(sentName).toBe('Neue WG');
		await expect(name).toHaveCount(0);
		await expect(page.getByRole('button', { name: /^Neue WG/ })).toBeFocused();
	});
});

test.describe('settings help links', () => {
	skipUnlessFixtures();

	for (const { locale, help, name, href } of [
		{ locale: 'de', help: 'Hilfe', name: 'Häufige Fragen', href: 'https://manawg.com/faq' },
		{
			locale: 'en',
			help: 'Help',
			name: 'Frequently asked questions',
			href: 'https://manawg.com/en/faq',
		},
	]) {
		test(`help lists the ${locale} FAQ first, opening in a new tab`, async ({ page }) => {
			const base = new URL(process.env.BASE_URL ?? 'http://localhost:3101');
			await page
				.context()
				.addCookies([{ name: 'manawg_locale', value: locale, domain: base.hostname, path: '/' }]);
			await setupMember(page);
			await navigateToFeature(page, `/wg/${FIXTURE_WG.shareCode}/settings`);
			await page.getByRole('button', { name: help, exact: true }).click();
			const links = page.getByRole('dialog', { name: help, exact: true }).getByRole('link');
			const first = links.first();
			await expect(first).toHaveAccessibleName(new RegExp(name));
			await expect(first).toHaveAttribute(
				'href',
				`${href}?utm_source=app&utm_medium=referral&utm_campaign=help`,
			);
			await expect(first).toHaveAttribute('target', '_blank');
			await expect(first).toHaveAttribute('rel', 'noopener noreferrer');
			await expect(links.nth(1)).toHaveAttribute('href', /^mailto:support@example\.test/);
		});
	}
});

test.describe('invitations', () => {
	skipUnlessFixtures();

	test('native share success does not mark the invite link as copied', async ({ page }) => {
		// Stub the Web Share API so the share button takes its success branch instead
		// of falling back to clipboard copy.
		await page.addInitScript(() => {
			Object.defineProperty(window.navigator, 'share', {
				configurable: true,
				value: () => Promise.resolve(),
			});
		});
		await setupMember(page);
		await navigateToFeature(page, `/wg/${FIXTURE_WG.shareCode}/settings#access`);
		await page.getByRole('button', { name: 'Einladen', exact: true }).click();
		await expect(page.getByRole('dialog', { name: 'Einladung' })).toBeVisible();
		await expect(page.getByRole('button', { name: 'Per E-Mail einladen' })).toBeVisible();
		await expect(page.getByText('/invite/fixture-invite-token01')).toBeVisible();

		await page.getByRole('button', { name: 'Teilen', exact: true }).click();

		// A real share (not a clipboard copy) must not announce that anything was copied.
		await expect(page.getByText('Einladung kopiert.')).toHaveCount(0);
		await expect(page.getByText('Link kopiert.')).toHaveCount(0);
		await expect(page.getByRole('button', { name: 'Einladungslink kopieren' })).toBeVisible();
	});

	test('deactivating another member shows their open balances and succeeds', async ({ page }) => {
		const otherMember = { id: '0ab8c8f2-5d03-4a84-aadc-4c5d7e8abf55', name: 'Mina' };
		await setupMember(page);

		await page.route(`**/api/wg/${FIXTURE_WG.shareCode}/members`, async (route) => {
			if (route.request().method() !== 'GET') return route.fallback();
			return route.fulfill({
				json: {
					members: [
						{ id: FIXTURE_WG.memberId, name: FIXTURE_WG.memberName, color: null, active: true },
						{ id: otherMember.id, name: otherMember.name, color: null, active: true },
					],
					viewerIsAdmin: true,
				},
			});
		});
		await page.route(
			`**/api/wg/${FIXTURE_WG.shareCode}/members/${otherMember.id}`,
			async (route) => {
				const method = route.request().method();
				if (method === 'GET') {
					return route.fulfill({
						json: {
							member: { id: otherMember.id, name: otherMember.name, active: true },
							openBalances: [],
							finalMail: false,
						},
					});
				}
				if (method === 'PATCH') {
					return route.fulfill({
						json: { member: { id: otherMember.id, name: otherMember.name, active: false } },
					});
				}
				return route.fallback();
			},
		);

		await page.route(`**/api/wg/${FIXTURE_WG.shareCode}/chores`, (route) =>
			route.fulfill({
				json: {
					chores: [
						{ id: 'bath', title: 'Bad putzen', assignedMemberId: otherMember.id },
						{ id: 'bins', title: 'Müll rausbringen', assignedMemberId: FIXTURE_WG.memberId },
					],
				},
			}),
		);
		await page.route(`**/api/wg/${FIXTURE_WG.shareCode}/dashboard`, async (route) => {
			const response = await route.fetch();
			const balance = (memberId: string, memberName: string, balanceCents: number) => ({
				memberId,
				memberName,
				color: null,
				currency: 'EUR',
				paidCents: 0,
				owedCents: 0,
				balanceCents,
			});
			return route.fulfill({
				response,
				json: {
					...(await response.json()),
					balances: [
						balance(FIXTURE_WG.memberId, FIXTURE_WG.memberName, -1250),
						balance(otherMember.id, otherMember.name, 1250),
					],
				},
			});
		});

		await navigateToFeature(page, `/wg/${FIXTURE_WG.shareCode}/settings`);
		await page
			.getByRole('list', { name: 'Wer hier wohnt' })
			.getByRole('button', { name: otherMember.name, exact: true })
			.click();
		await page
			.getByRole('button', { name: `Weitere Aktionen: ${otherMember.name}`, exact: true })
			.click();
		await page.getByRole('menuitem', { name: 'Als ausgezogen markieren', exact: true }).click();

		const dialog = page.getByRole('alertdialog', { name: `Ist ${otherMember.name} ausgezogen?` });
		await expect(dialog).toBeVisible();
		// The same amount as on the money page, said to the person reading it.
		await expect(dialog.getByText(`Du schuldest ${otherMember.name}`)).toBeVisible();
		await expect(dialog.getByText(/^12,50\s€$/)).toBeVisible();
		await expect(dialog.getByText('Aufgaben, die dann frei werden: Bad putzen.')).toBeVisible();

		const confirmButton = dialog.getByRole('button', { name: 'Ja, ausgezogen', exact: true });
		await expect(confirmButton).toBeEnabled();
		await confirmButton.click();

		await expect(page.getByText(`${otherMember.name} ist als ausgezogen markiert.`)).toBeVisible();
	});

	test('reactivating a former member keeps their name at the start of the accessible label', async ({
		page,
	}) => {
		const otherMember = { id: '0ab8c8f2-5d03-4a84-aadc-4c5d7e8abf55', name: 'Mina' };
		await setupMember(page);

		let reactivated = false;
		await page.route(`**/api/wg/${FIXTURE_WG.shareCode}/members`, async (route) => {
			if (route.request().method() !== 'GET') return route.fallback();
			return route.fulfill({
				json: {
					members: [
						{ id: FIXTURE_WG.memberId, name: FIXTURE_WG.memberName, color: null, active: true },
						{ id: otherMember.id, name: otherMember.name, color: null, active: reactivated },
					],
					viewerIsAdmin: true,
				},
			});
		});
		await page.route(
			`**/api/wg/${FIXTURE_WG.shareCode}/members/${otherMember.id}`,
			async (route) => {
				if (route.request().method() !== 'PATCH') return route.fallback();
				reactivated = true;
				return route.fulfill({
					json: { member: { id: otherMember.id, name: otherMember.name, active: true } },
				});
			},
		);

		await navigateToFeature(page, `/wg/${FIXTURE_WG.shareCode}/settings#access`);
		const movedOut = page.getByRole('region', { name: 'Ausgezogen' });
		await expect(movedOut.getByText('Verlauf bleibt erhalten')).toBeVisible();
		// WCAG 2.5.3 — the visible "Zurückholen" label must stay at the start of the
		// accessible name, disambiguated by the affected member's name.
		await page
			.getByRole('button', { name: `Zurückholen: ${otherMember.name}`, exact: true })
			.click();

		await expect(page.getByText(`${otherMember.name} ist wieder dabei.`)).toBeVisible();
	});

	test('cancelling "WG verlassen" returns focus to its button', async ({ page }) => {
		await setupMember(page);
		await page.route(`**/api/wg/${FIXTURE_WG.shareCode}/members`, async (route) => {
			if (route.request().method() !== 'GET') return route.fallback();
			return route.fulfill({
				json: {
					members: [
						{ id: FIXTURE_WG.memberId, name: FIXTURE_WG.memberName, color: null, active: true },
						{ id: '0ab8c8f2-5d03-4a84-aadc-4c5d7e8abf55', name: 'Mina', color: null, active: true },
					],
					viewerIsAdmin: false,
				},
			});
		});

		await navigateToFeature(page, `/wg/${FIXTURE_WG.shareCode}/settings#access`);
		const leave = page.getByRole('button', { name: 'WG verlassen', exact: true });
		await unfoldDangerZone(page);
		await leave.click();

		// WCAG 2.5.3 — the visible "Abbrechen"/"Verlassen" labels must stay at the
		// start of the accessible name, disambiguated by the self-leave action.
		const cancel = page.getByRole('button', { name: 'Abbrechen: WG verlassen', exact: true });
		await expect(cancel).toBeVisible();
		await expect(
			page.getByRole('button', { name: 'Verlassen: WG verlassen', exact: true }),
		).toBeVisible();
		await cancel.click();

		await expect(leave).toBeFocused();
	});

	test('hides email invitations when mail is unavailable while keeping link sharing', async ({
		page,
	}) => {
		await page.route(`**/api/wg/${FIXTURE_WG.shareCode}/invites`, (route) =>
			route.request().method() === 'GET'
				? route.fulfill({ json: { invites: [], mailConfigured: false } })
				: route.fallback(),
		);
		await setupMember(page);
		await navigateToFeature(page, `/wg/${FIXTURE_WG.shareCode}/settings#access`);
		await page.getByRole('button', { name: 'Einladen', exact: true }).click();
		await expect(page.getByRole('button', { name: 'Einladungslink kopieren' })).toBeVisible();
		await expect(page.getByRole('button', { name: 'Teilen', exact: true })).toBeVisible();
		await expect(page.getByRole('button', { name: 'Per E-Mail einladen' })).toHaveCount(0);
	});

	test('an invitation sent by email shows up in the list of active invitations', async ({
		page,
	}) => {
		const invite = (id: string) => ({
			id,
			createdAt: new Date().toISOString(),
			expiresAt: new Date(Date.now() + 7 * 86_400_000).toISOString(),
			maxUses: 10,
			useCount: 0,
			createdByName: FIXTURE_WG.memberName,
		});
		const invites = [invite('11111111-1111-4111-8111-111111111111')];
		await page.route(`**/api/wg/${FIXTURE_WG.shareCode}/invites`, (route) =>
			route.request().method() === 'GET'
				? route.fulfill({ json: { invites, mailConfigured: true } })
				: route.fallback(),
		);
		await page.route(`**/api/wg/${FIXTURE_WG.shareCode}/invitations`, (route) => {
			invites.unshift(invite('22222222-2222-4222-8222-222222222222'));
			return route.fulfill({ json: { status: 'sent' } });
		});
		await setupMember(page);
		await navigateToFeature(page, `/wg/${FIXTURE_WG.shareCode}/settings#access`);

		const active = page.getByRole('list', { name: 'Aktive Einladungen' }).getByRole('listitem');
		await expect(active).toHaveCount(1);
		await page.getByRole('button', { name: 'Einladen', exact: true }).click();
		await page.getByRole('button', { name: 'Per E-Mail einladen' }).click();
		await page.getByLabel('Per E-Mail einladen').fill('mitbewohner@example.com');
		await page.getByRole('button', { name: 'Einladung senden' }).click();

		await expect(
			page.getByText('Einladung an mitbewohner@example.com ist unterwegs.'),
		).toBeVisible();
		await page
			.getByRole('dialog', { name: 'Einladung' })
			.getByRole('button', { name: 'Schließen', exact: true })
			.click();
		await expect(active).toHaveCount(2);
	});
});
