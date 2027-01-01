// Chat: compose/Enter semantics, edit focus, failed sends, iOS keyboard, read receipts and 200% reflow.
// Why: the composer must never lose a draft and must stay usable above the iOS keyboard.

import { expect, type Page, test } from '@playwright/test';
import {
	dismissOnboarding,
	FIXTURE_WG,
	mockUnreadCount,
	navigateToFeature,
	setupMember,
	skipUnlessFixtures,
} from './support/helpers';

test.describe('chat edit focus', () => {
	skipUnlessFixtures();

	const MESSAGE_ID = '8c1bb4a9-4722-42fe-bb86-aebf2e2d5b11';

	async function openEditorFromKeyboard(page: import('@playwright/test').Page) {
		const message = page.locator(`#message-${MESSAGE_ID}`);
		const actions = message.getByRole('button', { name: /Aktionen für Nachricht/ });
		await actions.focus();
		await page.keyboard.press('Enter');
		const sheet = page.getByRole('dialog', { name: 'Deine Nachricht' });
		await expect(sheet.getByRole('button', { name: 'Mit 👍 reagieren' })).toBeVisible();
		await expect
			.poll(() => sheet.evaluate((element) => element.contains(document.activeElement)))
			.toBe(true);
		// The reaction bar (six emojis and "+"), reply and copy come before edit.
		const editAction = sheet.getByRole('button', { name: 'Bearbeiten' });
		for (let step = 0; step < 12; step++) {
			if (await editAction.evaluate((element) => element === document.activeElement)) break;
			await page.keyboard.press('Tab');
		}
		await expect(editAction).toBeFocused();
		await page.keyboard.press('Enter');
		const editor = message.getByRole('textbox', { name: 'Nachricht bearbeiten' });
		await expect(editor).toBeVisible();
		return { actions, editor, message };
	}

	// Minimal matrix: 320px light at 16px and 320px dark at 32px text.
	for (const [colorScheme, width, fontSize] of [
		['light', 320, 16],
		['dark', 320, 32],
	] as const) {
		test(`chat edit keeps keyboard focus through open, Escape, and cancel (${width}px, ${colorScheme}, ${fontSize}px)`, async ({
			page,
		}) => {
			await page.setViewportSize({ width, height: 740 });
			await page.emulateMedia({ colorScheme });
			await setupMember(page);
			await navigateToFeature(page, `/wg/${FIXTURE_WG.shareCode}/chat`);
			await dismissOnboarding(page);
			const appliedFontSize = await page.evaluate((size) => {
				document.documentElement.style.fontSize = `${size}px`;
				return getComputedStyle(document.documentElement).fontSize;
			}, fontSize);
			expect(appliedFontSize).toBe(`${fontSize}px`);

			const { actions, editor, message } = await openEditorFromKeyboard(page);
			await expect(editor).toBeFocused();
			await page.keyboard.press('Escape');
			await expect(editor).toBeHidden();
			await expect(actions).toBeFocused();

			const reopened = await openEditorFromKeyboard(page);
			await expect(reopened.editor).toBeFocused();
			await page.keyboard.press('Tab');
			const cancel = message.getByRole('button', { name: 'Abbrechen' });
			await expect(cancel).toBeFocused();
			await page.keyboard.press('Enter');
			await expect(reopened.editor).toBeHidden();
			await expect(reopened.actions).toBeFocused();
		});
	}

	test('saving an edited chat message returns keyboard focus to its actions button', async ({
		page,
	}) => {
		await page.setViewportSize({ width: 320, height: 740 });
		await setupMember(page);
		await page.route(
			`**/api/wg/${FIXTURE_WG.shareCode}/chat/messages/${MESSAGE_ID}`,
			async (route) => {
				if (route.request().method() !== 'PATCH') return route.fallback();
				const { body } = route.request().postDataJSON() as { body: string };
				await route.fulfill({
					json: {
						message: { id: MESSAGE_ID, body, editedAt: new Date().toISOString() },
					},
				});
			},
		);
		await navigateToFeature(page, `/wg/${FIXTURE_WG.shareCode}/chat`);
		await dismissOnboarding(page);

		const { actions, editor, message } = await openEditorFromKeyboard(page);
		await editor.fill('Geänderte Chat-Nachricht');
		await editor.press('ControlOrMeta+Enter');
		await expect(editor).toBeHidden();
		await expect(message).toContainText('Geänderte Chat-Nachricht');
		await expect(actions).toBeFocused();
	});

	test('saving unchanged text sends no PATCH and a deleted message drops its edited marker', async ({
		page,
	}) => {
		await setupMember(page);
		let patches = 0;
		await page.route(
			`**/api/wg/${FIXTURE_WG.shareCode}/chat/messages/${MESSAGE_ID}`,
			async (route) => {
				const method = route.request().method();
				if (method === 'DELETE') return route.fulfill({ json: { ok: true } });
				if (method !== 'PATCH') return route.fallback();
				patches += 1;
				const { body } = route.request().postDataJSON() as { body: string };
				await route.fulfill({
					json: { message: { id: MESSAGE_ID, body, editedAt: new Date().toISOString() } },
				});
			},
		);
		await navigateToFeature(page, `/wg/${FIXTURE_WG.shareCode}/chat`);
		await dismissOnboarding(page);

		const first = await openEditorFromKeyboard(page);
		await first.editor.press('ControlOrMeta+Enter');
		await expect(first.editor).toBeHidden();
		expect(patches).toBe(0);
		await expect(first.message).not.toContainText('bearbeitet');

		const second = await openEditorFromKeyboard(page);
		await second.editor.fill('Geänderte Chat-Nachricht');
		await second.editor.press('ControlOrMeta+Enter');
		await expect(second.message).toContainText('bearbeitet');
		expect(patches).toBe(1);

		// The quote in the middle of the bubble has its own tap: it jumps to the quoted message.
		await second.actions.click({ position: { x: 20, y: 4 } });
		await page.getByRole('dialog').getByRole('button', { name: 'Löschen' }).click();
		await page.getByRole('alertdialog').getByRole('button', { name: 'Jetzt löschen' }).click();
		await expect(second.message).toContainText('gelöscht');
		await expect(second.message).not.toContainText('bearbeitet');
	});

	test('a tap on a quote jumps to the message and opens no menu', async ({ page }) => {
		await setupMember(page);
		await navigateToFeature(page, `/wg/${FIXTURE_WG.shareCode}/chat`);
		await dismissOnboarding(page);
		const quote = page.locator(`#message-${MESSAGE_ID}`).getByRole('button', { name: /^Zu/ });
		// A real click: something above the quote would take it.
		await quote.click();
		await expect(page.locator('#message-1c2c9254-5945-4774-9f03-d12e772d3a6f')).toBeInViewport();
		await expect(page.getByRole('dialog')).toHaveCount(0);
	});

	test('a vanished reply target tells how to continue and gives the text back', async ({
		page,
	}) => {
		await page.setViewportSize({ width: 360, height: 740 });
		await setupMember(page);
		await mockUnreadCount(page, `/api/wg/${FIXTURE_WG.shareCode}`);
		await page.route(`**/api/wg/${FIXTURE_WG.shareCode}/chat/messages*`, (route) =>
			route.request().method() === 'POST'
				? route.fulfill({ status: 400, json: { error: 'reply_to_not_found' } })
				: route.fulfill({ json: { messages: [], refreshedMessages: [], reactions: [] } }),
		);
		await navigateToFeature(page, `/wg/${FIXTURE_WG.shareCode}/chat`);
		await dismissOnboarding(page);

		await page
			.locator(`#message-${MESSAGE_ID}`)
			.getByRole('button', { name: /Aktionen für Nachricht/ })
			.click({ position: { x: 20, y: 4 } });
		await page.getByRole('dialog').getByRole('button', { name: 'Antworten' }).click();
		const composer = page.getByRole('textbox', { name: 'Chat-Nachricht' });
		await composer.fill('Hallo zurück');
		await page.getByRole('button', { name: 'Nachricht senden' }).click();
		await expect(composer).toHaveValue('');
		await expect(page.getByText('Entferne die Antwort und sende erneut.')).toBeVisible();
		const unsent = page.locator('[data-slot="bubble-content"]').filter({ hasText: 'Hallo zurück' });
		await expect(unsent).toBeVisible();

		await page.getByRole('log').getByRole('button', { name: 'Bearbeiten', exact: true }).click();
		await expect(composer).toHaveValue('Hallo zurück');
		await expect(composer).toBeFocused();
		await expect(page.getByRole('button', { name: 'Antwort abbrechen' })).toBeVisible();
		await expect(unsent).toBeHidden();
	});
});

test.describe('chat ios keyboard', () => {
	skipUnlessFixtures();

	test('chat composer sits on the iOS keyboard after Safari pans the page', async ({ page }) => {
		await page.setViewportSize({ width: 393, height: 659 });
		// iOS Safari keeps the layout viewport, shrinks the visual viewport and pans it.
		await page.addInitScript(() => {
			const state = { height: window.innerHeight, offsetTop: 0 };
			const viewport = new EventTarget();
			Object.defineProperties(viewport, {
				height: { get: () => state.height },
				width: { get: () => window.innerWidth },
				offsetTop: { get: () => state.offsetTop },
				offsetLeft: { get: () => 0 },
				scale: { get: () => 1 },
			});
			Object.defineProperty(window, 'visualViewport', { get: () => viewport });
			Object.assign(window, { __iosKeyboard: { state, viewport } });
		});
		await setupMember(page);
		await navigateToFeature(page, `/wg/${FIXTURE_WG.shareCode}/chat`);
		await dismissOnboarding(page);
		const composer = page.getByRole('textbox', { name: 'Chat-Nachricht' });
		await expect(composer).toBeVisible();

		// The composer renders before React hydrates, so the keyboard events are replayed until the
		// page reacts to them.
		await expect
			.poll(() =>
				page.evaluate(async () => {
					const { state, viewport } = (
						window as unknown as {
							__iosKeyboard: {
								state: { height: number; offsetTop: number };
								viewport: EventTarget;
							};
						}
					).__iosKeyboard;
					const field = document.querySelector<HTMLTextAreaElement>(
						'textarea[aria-label="Chat-Nachricht"]',
					);
					if (!field) throw new Error('composer missing');
					field.blur();
					field.focus();
					state.height = window.innerHeight - 336;
					state.offsetTop = field.getBoundingClientRect().bottom + 8 - state.height;
					viewport.dispatchEvent(new Event('resize'));
					viewport.dispatchEvent(new Event('scroll'));
					await new Promise((resolve) => requestAnimationFrame(resolve));
					const composer = field.closest('[data-chat-composer]');
					return Math.abs(
						state.offsetTop + state.height - (composer?.getBoundingClientRect().bottom ?? 0),
					);
				}),
			)
			.toBeLessThan(1);
	});

	test('chat document does not overshoot the viewport at rest', async ({ page }) => {
		// The WG shell reserves padding-bottom for the fixed bottom nav, which the chat hides. The
		// reserve must be cancelled here, otherwise the whole page (not just the message list)
		// rubber-bands on iOS.
		await page.setViewportSize({ width: 390, height: 844 });
		await setupMember(page);
		await navigateToFeature(page, `/wg/${FIXTURE_WG.shareCode}/chat`);
		await dismissOnboarding(page);
		await expect(page.getByRole('textbox', { name: 'Chat-Nachricht' })).toBeVisible();
		const overshoot = await page.evaluate(
			() => document.documentElement.scrollHeight - window.innerHeight,
		);
		expect(overshoot).toBeLessThanOrEqual(0);
	});

	test('chat composer stays on screen while the offline banner is shown', async ({
		page,
		context,
	}) => {
		await page.setViewportSize({ width: 390, height: 844 });
		await setupMember(page);
		await navigateToFeature(page, `/wg/${FIXTURE_WG.shareCode}/chat`);
		await dismissOnboarding(page);
		await expect(page.getByRole('textbox', { name: 'Chat-Nachricht' })).toBeVisible();
		await page.waitForLoadState('networkidle');
		await context.setOffline(true);
		await expect(page.locator('[data-offline-banner]')).toBeVisible();
		await expect
			.poll(() =>
				page.evaluate(() => {
					const composer = document
						.querySelector('textarea[aria-label="Chat-Nachricht"]')
						?.closest('[data-chat-composer]')
						?.getBoundingClientRect();
					return composer ? Math.round(window.innerHeight - composer.bottom) : null;
				}),
			)
			.toBeGreaterThanOrEqual(0);
		await context.setOffline(false);
	});
});

test.describe('chat read receipt', () => {
	skipUnlessFixtures();

	test('a lost read receipt is sent again with the next poll', async ({ page }) => {
		await setupMember(page);
		await mockUnreadCount(page, `/api/wg/${FIXTURE_WG.shareCode}`, 2);
		await page.route(`**/api/wg/${FIXTURE_WG.shareCode}/chat/messages*`, (route) =>
			route.fulfill({ json: { messages: [], refreshedMessages: [], reactions: [] } }),
		);
		const receipts: string[] = [];
		await page.route(`**/api/wg/${FIXTURE_WG.shareCode}/chat/read`, (route) => {
			receipts.push(route.request().postDataJSON().lastReadMessageId);
			return receipts.length === 1
				? route.abort('failed')
				: route.fulfill({ json: { ok: true, applied: true } });
		});
		await page.goto(`/wg/${FIXTURE_WG.shareCode}/chat`);
		await dismissOnboarding(page);
		await expect
			.poll(() => receipts, { timeout: 20_000 })
			.toEqual(Array(2).fill('8c1bb4a9-4722-42fe-bb86-aebf2e2d5b11'));
	});
});

test.describe('chat compose', () => {
	skipUnlessFixtures();

	const SHARE_CODE = FIXTURE_WG.shareCode;
	const MEMBER = {
		id: FIXTURE_WG.memberId,
		name: 'Jonas',
		active: true,
	};

	async function mockChatApi(page: Page, sentBodies: string[]): Promise<void> {
		let sentMessage: Record<string, unknown> | null = null;
		await page.route(`**/api/wg/${SHARE_CODE}`, (route) =>
			route.fulfill({ json: { currentMember: { memberId: MEMBER.id, name: MEMBER.name } } }),
		);
		await page.route(`**/api/wg/${SHARE_CODE}/members`, (route) =>
			route.fulfill({ json: { members: [MEMBER] } }),
		);
		await mockUnreadCount(page, `/api/wg/${SHARE_CODE}`);
		await page.route(`**/api/wg/${SHARE_CODE}/chat/read`, (route) =>
			route.fulfill({ json: { ok: true } }),
		);
		await page.route(`**/api/wg/${SHARE_CODE}/chat/messages*`, async (route) => {
			if (route.request().method() === 'POST') {
				const payload = route.request().postDataJSON() as { body: string };
				sentBodies.push(payload.body);
				sentMessage = {
					id: `sent-${sentBodies.length}`,
					wgId: FIXTURE_WG.id,
					senderMemberId: MEMBER.id,
					kind: 'user',
					body: payload.body,
					imageUrl: null,
					replyToMessageId: null,
					systemKind: null,
					systemPayload: null,
					createdAt: new Date().toISOString(),
					editedAt: null,
					deletedAt: null,
				};
				await route.fulfill({
					json: {
						message: sentMessage,
						warning: null,
					},
				});
				return;
			}
			await route.fulfill({ json: { messages: sentMessage ? [sentMessage] : [], reactions: [] } });
		});
	}

	for (const colorScheme of ['light'] as const) {
		for (const width of [320] as const) {
			test(`chat keeps Enter as newline, preserves the draft, and reads it after reload (${colorScheme}, ${width}px)`, async ({
				page,
			}) => {
				await page.setViewportSize({ width, height: 740 });
				await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
				await setupMember(page);
				const sentBodies: string[] = [];
				await mockChatApi(page, sentBodies);
				await navigateToFeature(page, `/wg/${SHARE_CODE}/chat`);
				await dismissOnboarding(page);

				const composer = page.getByRole('textbox', { name: 'Chat-Nachricht' });
				const send = page.getByRole('button', { name: 'Nachricht senden' });
				await expect(composer).toBeVisible();
				await expect(send).toBeHidden();
				await composer.fill('Erste Zeile');
				await composer.press('Enter');
				await composer.type('Zweite Zeile');
				await expect(composer).toHaveValue('Erste Zeile\nZweite Zeile');
				await expect.poll(() => sentBodies.length).toBe(0);

				await page.goto(`/wg/${SHARE_CODE}/shopping`, { waitUntil: 'domcontentloaded' });
				await expect(page).toHaveURL(new RegExp(`/wg/${SHARE_CODE}/shopping$`));
				await navigateToFeature(page, `/wg/${SHARE_CODE}/chat`);
				await dismissOnboarding(page);
				await expect(composer).toHaveValue('Erste Zeile\nZweite Zeile');

				await send.click();
				await expect.poll(() => sentBodies).toEqual(['Erste Zeile\nZweite Zeile']);
				await expect(composer).toHaveValue('');

				await page.reload({ waitUntil: 'domcontentloaded' });
				await dismissOnboarding(page);
				const messageBody = page
					.locator('[data-slot="bubble-content"] .whitespace-pre-wrap')
					.filter({ hasText: 'Erste Zeile' });
				// ChatView polls after an SSR history payload, so wait for the mocked readback.
				await expect(messageBody).toHaveText(/Erste Zeile\s+Zweite Zeile/, { timeout: 15_000 });
			});
		}
	}

	test('desktop chat shortcut sends only on ControlOrMeta+Enter', async ({ page }) => {
		await page.setViewportSize({ width: 1280, height: 720 });
		await setupMember(page);
		const sentBodies: string[] = [];
		await mockChatApi(page, sentBodies);
		await navigateToFeature(page, `/wg/${SHARE_CODE}/chat`);
		await dismissOnboarding(page);

		const composer = page.getByRole('textbox', { name: 'Chat-Nachricht' });
		await composer.fill('Desktop shortcut');
		await composer.press('ControlOrMeta+Enter');
		await expect.poll(() => sentBodies).toEqual(['Desktop shortcut']);
	});
});

test.describe('chat pinboard reflow 200', () => {
	skipUnlessFixtures();

	// WCAG 1.4.10 Reflow + 1.4.4 Resize Text: existing specs cover Chat's edit-focus
	// behaviour and the noticeboard's individual comment layout at 320px/32px root font-size, but
	// nothing asserted the *whole page* (composer, filter bar, message list together)
	// never grows a horizontal scrollbar once every element inherits a doubled root
	// font-size. This closes that gap for the two routes that didn't already have a
	// page-level scrollWidth assertion at 200% text.
	function announcement(id: string, content: string) {
		return {
			id,
			authorMemberId: FIXTURE_WG.memberId,
			content,
			imageUrl: null,
			kind: 'info',
			status: 'open',
			source: 'manual',
			sourcePath: null,
			pinnedAt: null,
			resolvedAt: null,
			resolvedByMemberId: null,
			createdAt: new Date().toISOString(),
			reactionCounts: {},
			myReactions: [],
			takers: [],
			comments: [],
		};
	}

	for (const colorScheme of ['light', 'dark'] as const) {
		test(`chat page reflows without horizontal scroll at 320px/200% text (${colorScheme})`, async ({
			page,
		}) => {
			await page.setViewportSize({ width: 320, height: 740 });
			await page.emulateMedia({ colorScheme });
			await setupMember(page);
			await navigateToFeature(page, `/wg/${FIXTURE_WG.shareCode}/chat`);
			await dismissOnboarding(page);
			await expect(page.getByRole('textbox').last()).toBeVisible();

			await page.evaluate(() => {
				document.documentElement.style.fontSize = '32px';
			});
			expect(await page.locator('html').evaluate((el) => getComputedStyle(el).fontSize)).toBe(
				'32px',
			);
			expect(
				await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
			).toBe(true);
			await expect(page.getByRole('textbox').last()).toBeVisible();
		});

		test(`pinboard page reflows without horizontal scroll at 320px/200% text (${colorScheme})`, async ({
			page,
		}) => {
			await page.setViewportSize({ width: 320, height: 740 });
			await page.emulateMedia({ colorScheme });
			await setupMember(page);
			await page.route(`**/api/wg/${FIXTURE_WG.shareCode}/announcements*`, async (route) => {
				if (route.request().method() !== 'GET') return route.continue();
				return route.fulfill({
					json: {
						announcements: [
							announcement(
								'post-reflow',
								'Ein etwas längerer Pinnwand-Beitrag, der bei 200% Textgröße nicht umbrechen darf',
							),
						],
					},
				});
			});
			await navigateToFeature(page, `/wg/${FIXTURE_WG.shareCode}/pinboard`);
			await dismissOnboarding(page);
			await expect(
				page.getByText('Ein etwas längerer Pinnwand-Beitrag', { exact: false }),
			).toBeVisible();

			await page.evaluate(() => {
				document.documentElement.style.fontSize = '32px';
			});
			expect(await page.locator('html').evaluate((el) => getComputedStyle(el).fontSize)).toBe(
				'32px',
			);
			expect(
				await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
			).toBe(true);
			await expect(
				page.getByText('Ein etwas längerer Pinnwand-Beitrag', { exact: false }),
			).toBeVisible();
		});
	}
});

test.describe('chat scroll position', () => {
	skipUnlessFixtures();

	/** Messages a second apart, the last one `endsAgo` seconds old. */
	function textMessages(length: number, body: (index: number) => string, endsAgo = 1) {
		const now = Date.now();
		return Array.from({ length }, (_, index) => {
			const age = length - 1 - index + endsAgo;
			return {
				id: `00000000-0000-4000-8000-${String(1000 - age).padStart(12, '0')}`,
				wgId: FIXTURE_WG.id,
				senderMemberId: FIXTURE_WG.memberId,
				kind: 'text',
				body: body(index),
				imageUrl: null,
				replyToMessageId: null,
				systemKind: null,
				systemPayload: null,
				createdAt: new Date(now - age * 1000).toISOString(),
				editedAt: null,
				deletedAt: null,
			};
		});
	}

	async function scrollOffEnd(page: Page) {
		const messages = textMessages(40, (index) => `Scroll-Nachricht ${index + 1}`);
		await page.route(`**/api/wg/${FIXTURE_WG.shareCode}/chat/messages*`, (route) =>
			route.request().method() === 'GET'
				? route.fulfill({ json: { messages, reactions: [] } })
				: route.fallback(),
		);
		await page.reload({ waitUntil: 'domcontentloaded' });
		await dismissOnboarding(page);
		// The time follows the words directly: from 9 to 10 o'clock message 3 reads "39:14" as well.
		await expect(page.getByText('Scroll-Nachricht 39').last()).toBeVisible({
			timeout: 15_000,
		});
		const viewport = page.locator('[data-slot="message-scroller-viewport"]');
		const button = page.getByRole('button', { name: 'Zum Ende scrollen' });
		// The scroller can still be settling at the end after the first render and swallow a single jump,
		// so retry until the button is active. Without a gesture it would still follow the end.
		await expect(async () => {
			await viewport.dispatchEvent('wheel');
			await viewport.evaluate((el) => {
				el.scrollTop = 0;
			});
			await expect(button).toHaveAttribute('data-active', 'true', { timeout: 1000 });
		}).toPass({ timeout: 15_000 });
		return { viewport, button };
	}

	for (const [reducedMotion, expectJump] of [
		['reduce', true],
		['no-preference', false],
	] as const) {
		test(`scroll-to-end button ${expectJump ? 'jumps' : 'animates'} with reducedMotion=${reducedMotion}`, async ({
			page,
		}) => {
			await page.setViewportSize({ width: 320, height: 520 });
			await page.emulateMedia({ reducedMotion });
			await setupMember(page);
			await navigateToFeature(page, `/wg/${FIXTURE_WG.shareCode}/chat`);
			await dismissOnboarding(page);
			const { viewport, button } = await scrollOffEnd(page);

			await button.click();
			// One frame after the click: a smooth scroll has barely moved, an instant one has arrived.
			const atEnd = await viewport.evaluate(
				(el) =>
					new Promise<boolean>((resolve) =>
						requestAnimationFrame(() =>
							requestAnimationFrame(() =>
								resolve(el.scrollHeight - el.clientHeight - el.scrollTop <= 2),
							),
						),
					),
			);
			expect(atEnd).toBe(expectJump);
		});
	}

	test('the reply row and a long draft leave the last message in view', async ({ page }) => {
		await page.setViewportSize({ width: 320, height: 640 });
		await page.emulateMedia({ reducedMotion: 'reduce' });
		await setupMember(page);
		await navigateToFeature(page, `/wg/${FIXTURE_WG.shareCode}/chat`);
		await dismissOnboarding(page);
		const { viewport, button } = await scrollOffEnd(page);
		await button.click();
		const fromEnd = () =>
			viewport.evaluate((el) => Math.round(el.scrollHeight - el.clientHeight - el.scrollTop));
		await expect.poll(fromEnd).toBeLessThanOrEqual(1);

		// Scrolling on at the end makes the scroller stop following it.
		await viewport.dispatchEvent('wheel');
		await page
			.getByRole('button', { name: /Aktionen für Nachricht/ })
			.last()
			.click();
		await page.getByRole('dialog').getByRole('button', { name: 'Antworten' }).click();
		await expect(page.getByRole('button', { name: 'Antwort abbrechen' })).toBeVisible();
		await expect.poll(fromEnd).toBeLessThanOrEqual(1);
		await page.getByRole('textbox', { name: 'Chat-Nachricht' }).fill('Eins\nZwei\nDrei\nVier');
		await expect.poll(fromEnd).toBeLessThanOrEqual(1);
	});

	test('older messages load above the one being read without moving away from it', async ({
		page,
	}) => {
		await page.setViewportSize({ width: 320, height: 640 });
		await setupMember(page);
		const latest = textMessages(50, (index) => `Kurz ${index + 1}`);
		// Taller than everything loaded so far.
		const older = textMessages(50, () => 'Eine lange ältere Nachricht. '.repeat(12), 51);
		await page.route(`**/api/wg/${FIXTURE_WG.shareCode}/chat/messages*`, (route) => {
			if (route.request().method() !== 'GET') return route.fallback();
			const messages = new URL(route.request().url()).searchParams.has('before') ? older : latest;
			return route.fulfill({ json: { messages, refreshedMessages: [], reactions: [] } });
		});
		await navigateToFeature(page, `/wg/${FIXTURE_WG.shareCode}/chat`);
		await dismissOnboarding(page);
		await expect(page.locator(`#message-${latest.at(-1)?.id}`)).toBeInViewport({
			timeout: 15_000,
		});

		const viewport = page.locator('[data-slot="message-scroller-viewport"]');
		const loaded = page.locator(`#message-${older.at(-1)?.id}`);
		// Without a gesture the scroller would still follow the end.
		await viewport.dispatchEvent('wheel');
		await expect(async () => {
			if (!(await loaded.count()))
				await viewport.evaluate((el) => {
					el.scrollTop = 0;
				});
			await expect(loaded).toBeAttached({ timeout: 1000 });
		}).toPass({ timeout: 15_000 });
		await expect(page.locator(`#message-${latest[0]?.id}`)).toBeInViewport();
	});
});

/** Sends a message against a stubbed route and gives the button of its actions. */
async function sendMessage(page: Page, text: string) {
	await page.route(`**/api/wg/${FIXTURE_WG.shareCode}/chat/messages*`, async (route) => {
		if (route.request().method() !== 'POST') return route.fallback();
		const { body } = route.request().postDataJSON() as { body: string };
		await route.fulfill({
			json: {
				message: {
					id: 'b2f0a3d4-1111-4a2b-9c3d-000000000001',
					wgId: FIXTURE_WG.id,
					kind: 'user',
					senderMemberId: FIXTURE_WG.memberId,
					body,
					imageUrl: null,
					replyToMessageId: null,
					editedAt: null,
					deletedAt: null,
					createdAt: new Date().toISOString(),
				},
			},
		});
	});
	await navigateToFeature(page, `/wg/${FIXTURE_WG.shareCode}/chat`);
	await dismissOnboarding(page);
	await page.getByRole('textbox', { name: 'Chat-Nachricht' }).fill(text);
	await page.getByRole('button', { name: 'Nachricht senden' }).click();
	return page
		.locator('#message-b2f0a3d4-1111-4a2b-9c3d-000000000001')
		.getByRole('button', { name: /Aktionen für Nachricht/ });
}

/** Every address that is asked for ends up in a server log, prefetched links included. */
function askedAddresses(page: Page): string[] {
	const asked: string[] = [];
	page.on('request', (request) =>
		asked.push(decodeURIComponent(request.url().replace(/\+/g, ' '))),
	);
	return asked;
}

test.describe('chat message reuse', () => {
	skipUnlessFixtures();

	test('a message with an amount goes on to a filled in expense, and nothing is saved', async ({
		page,
	}) => {
		await page.setViewportSize({ width: 320, height: 740 });
		await setupMember(page);
		const posted: string[] = [];
		await page.route(`**/api/wg/${FIXTURE_WG.shareCode}/expenses*`, async (route) => {
			if (route.request().method() === 'POST') posted.push(route.request().url());
			return route.fallback();
		});
		const asked = askedAddresses(page);
		const actions = await sendMessage(page, 'Klopapier gekauft, 4,50 €');

		const reuse = page.getByRole('button', { name: 'Woanders eintragen …' });
		await actions.click();
		await reuse.click();
		const sheet = page.getByRole('dialog', { name: 'Woanders eintragen' });
		const first = sheet.getByRole('listitem').first();
		await expect(first.getByRole('link', { name: /Als Ausgabe eintragen/ })).toBeVisible();
		await expect(first).toContainText('Vorschlag');
		await page.keyboard.press('Escape');
		await expect(sheet).toBeHidden();
		await expect(actions).toBeFocused();
		await actions.click();
		await reuse.click();

		await first.getByRole('link').click();
		await expect(page).toHaveURL(/\/expenses/);
		const form = page.getByRole('dialog');
		await expect(form.getByLabel('Betrag', { exact: true })).toHaveValue('4,50');
		await expect(form.getByLabel('Beschreibung', { exact: true })).toHaveValue(/Klopapier gekauft/);
		await expect(page).toHaveURL(/\/expenses$/);
		await page.waitForLoadState('networkidle');
		expect(asked.filter((url) => /Klopapier|4,50/.test(url))).toEqual([]);
		expect(posted).toEqual([]);
	});

	test('a list goes on to the paste sheet without its text in the address', async ({ page }) => {
		await page.setViewportSize({ width: 320, height: 740 });
		await setupMember(page);
		const posted: string[] = [];
		await page.route(`**/api/wg/${FIXTURE_WG.shareCode}/shopping`, async (route) => {
			if (route.request().method() === 'GET') return route.fulfill({ json: { items: [] } });
			posted.push(route.request().url());
			return route.fallback();
		});
		const asked = askedAddresses(page);
		const actions = await sendMessage(page, 'Milch\nBrot');
		await actions.click();
		await page.getByRole('button', { name: 'Woanders eintragen …' }).click();
		await page
			.getByRole('dialog', { name: 'Woanders eintragen' })
			.getByRole('link', { name: /Auf die Einkaufsliste/ })
			.click();

		const sheet = page.getByRole('dialog', { name: 'Liste einfügen' });
		await expect(sheet.getByRole('checkbox', { name: 'Milch' })).toBeChecked();
		await expect(sheet.getByRole('checkbox', { name: 'Brot' })).toBeChecked();
		await expect(page).toHaveURL(/\/shopping$/);
		await page.waitForLoadState('networkidle');
		expect(asked.filter((url) => /Milch|Brot/.test(url))).toEqual([]);
		expect(posted).toEqual([]);
	});

	for (const { name, link, path, field } of [
		{ name: 'a chore', link: /In den Putzplan eintragen/, path: /\/chores$/, field: 'Aufgabe' },
		{ name: 'one shopping item', link: /Auf die Einkaufsliste/, path: /\/shopping$/, field: '' },
	]) {
		test(`a sentence goes on to ${name} without its text in the address`, async ({ page }) => {
			await page.setViewportSize({ width: 320, height: 740 });
			await setupMember(page);
			const asked = askedAddresses(page);
			const text = 'Klopapier ist leer, bitte mitbringen';
			const actions = await sendMessage(page, text);
			await actions.click();
			await page.getByRole('button', { name: 'Woanders eintragen …' }).click();
			await page
				.getByRole('dialog', { name: 'Woanders eintragen' })
				.getByRole('link', { name: link })
				.click();

			await expect(page).toHaveURL(path);
			const input = field
				? page.getByRole('dialog').getByRole('textbox', { name: field })
				: page.getByRole('textbox', { name: 'Artikel-Name' });
			await expect(input).toHaveValue(text);
			await expect(page.getByRole('dialog', { name: 'Liste einfügen' })).toBeHidden();
			await page.waitForLoadState('networkidle');
			expect(asked.filter((url) => /Klopapier/.test(url))).toEqual([]);
		});
	}
});
