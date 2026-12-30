// Noticeboard (announcements): comment edit focus, comment layout and refresh.
// Why: refreshes must not clobber a comment being edited.

import { expect, type Locator, type Page, test } from '@playwright/test';
import type { Announcement } from '../src/features/announcements/components/announcement-types';
import {
	dismissOnboarding,
	FIXTURE_WG,
	inMinimalMatrix,
	navigateToFeature,
	openFromCreateMenu,
	setupMember,
	skipUnlessFixtures,
} from './support/helpers';

/** The button below a post that opens its replies in a sheet; the name starts with the count. */
const repliesButton = (page: Page) =>
	page.getByRole('button', { name: /^(\d+ )?Antwort(en)?(, Entwurf)?: / });

/** Editing and removing a reply sit in the menu beside its bubble. */
async function chooseReplyAction(page: Page, row: Locator, name: RegExp): Promise<void> {
	await row.getByRole('button', { name: /^Aktionen für die Antwort:/ }).click();
	await page.getByRole('menuitem', { name }).click();
}

test.describe('pinboard comment edit focus', () => {
	skipUnlessFixtures();

	const ANNOUNCEMENT_ID = 'comment-edit-focus';

	function announcement(): Announcement {
		return {
			id: ANNOUNCEMENT_ID,
			authorMemberId: FIXTURE_WG.memberId,
			content: 'Kommentar für den Fokus-Test',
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
			comments: [
				{
					id: 'comment-focus',
					announcementId: ANNOUNCEMENT_ID,
					memberId: FIXTURE_WG.memberId,
					content: 'Diese Antwort lässt sich bearbeiten.',
					createdAt: new Date().toISOString(),
					authorName: FIXTURE_WG.memberName,
					authorColor: null,
				},
			],
		};
	}

	test('a lost comment edit response preserves the text already confirmed by a poll', async ({
		page,
	}) => {
		const remote = announcement();
		const response = Promise.withResolvers<void>();
		const patchStarted = Promise.withResolvers<void>();
		await setupMember(page);
		await page.route(`**/api/wg/${FIXTURE_WG.shareCode}/announcements*`, (route) =>
			route.request().method() === 'GET'
				? route.fulfill({ json: { announcements: [remote] } })
				: route.fallback(),
		);
		await page.route(
			`**/api/wg/${FIXTURE_WG.shareCode}/announcements/${ANNOUNCEMENT_ID}/comments/comment-focus`,
			async (route) => {
				remote.comments = remote.comments.flatMap((comment) => [
					{ ...comment, content: 'Neue Antwort.' },
					{ ...comment, id: 'comment-later', content: 'Nachladen bestätigt' },
				]);
				patchStarted.resolve();
				await response.promise;
				return route.abort('connectionreset');
			},
		);
		await navigateToFeature(page, `/wg/${FIXTURE_WG.shareCode}/pinboard`);
		await dismissOnboarding(page);
		await repliesButton(page).click();
		const panel = page.locator(`#announcement-comments-${ANNOUNCEMENT_ID}`);
		const row = panel.locator('li').first();
		await chooseReplyAction(page, row, /^Antwort bearbeiten:/);
		await row.getByRole('textbox', { name: 'Antwort bearbeiten' }).fill('Neue Antwort.');
		try {
			await row.getByRole('button', { name: /^Antwort speichern:/ }).click();
			await patchStarted.promise;
			await page.evaluate(() => window.dispatchEvent(new Event('focus')));
			await expect(panel.getByText('Nachladen bestätigt', { exact: true })).toBeVisible();
		} finally {
			response.resolve();
		}
		await expect(row.getByRole('alert')).toBeVisible();
		await row.getByRole('button', { name: 'Abbrechen', exact: true }).click();
		await expect(row.getByText('Neue Antwort.', { exact: true })).toBeVisible();
	});

	test('a failed comment edit keeps the editor and never shows the unsaved text', async ({
		page,
	}) => {
		await setupMember(page);
		await page.route(`**/api/wg/${FIXTURE_WG.shareCode}/announcements*`, (route) =>
			route.request().method() === 'GET'
				? route.fulfill({ json: { announcements: [announcement()] } })
				: route.fallback(),
		);
		await page.route(
			`**/api/wg/${FIXTURE_WG.shareCode}/announcements/${ANNOUNCEMENT_ID}/comments/comment-focus`,
			(route) => route.fulfill({ status: 500, json: { error: 'internal_error' } }),
		);
		await navigateToFeature(page, `/wg/${FIXTURE_WG.shareCode}/pinboard`);
		await dismissOnboarding(page);
		await repliesButton(page).click();
		const row = page.locator(`#announcement-comments-${ANNOUNCEMENT_ID} li`).first();
		await chooseReplyAction(page, row, /^Antwort bearbeiten:/);
		const editor = row.getByRole('textbox', { name: 'Antwort bearbeiten' });
		await editor.fill('Nie gespeichert');
		await row.getByRole('button', { name: /^Antwort speichern:/ }).click();
		await expect(row.getByRole('alert')).toBeVisible();
		await expect(editor).toBeFocused();
		await expect(editor).toHaveValue('Nie gespeichert');
		await row.getByRole('button', { name: 'Abbrechen', exact: true }).click();
		await expect(row.getByText('Diese Antwort lässt sich bearbeiten.')).toBeVisible();
		await expect(page.getByText('Nie gespeichert')).toHaveCount(0);
	});

	test('revealing pending posts preserves a comment saved after that snapshot', async ({
		page,
	}) => {
		const remote = announcement();
		const newPost = {
			...announcement(),
			id: 'new-post-after-comment',
			authorMemberId: 'member-other',
			content: 'Zusätzlicher Beitrag',
			comments: [],
		};
		let includeNew = false;
		let holdReads = false;
		const refreshStarted = Promise.withResolvers<void>();
		const refreshGate = Promise.withResolvers<void>();
		await setupMember(page);
		await page.route(`**/api/wg/${FIXTURE_WG.shareCode}/announcements*`, async (route) => {
			if (route.request().method() !== 'GET') return route.fallback();
			if (holdReads) {
				refreshStarted.resolve();
				await refreshGate.promise;
			}
			return route.fulfill({ json: { announcements: includeNew ? [newPost, remote] : [remote] } });
		});
		await page.route(
			`**/api/wg/${FIXTURE_WG.shareCode}/announcements/${ANNOUNCEMENT_ID}/comments/comment-focus`,
			(route) => {
				remote.comments = remote.comments.map((comment) => ({
					...comment,
					content: 'Gespeicherte Antwort.',
				}));
				holdReads = true;
				return route.fulfill({ json: { comment: remote.comments[0] } });
			},
		);
		await navigateToFeature(page, `/wg/${FIXTURE_WG.shareCode}/pinboard`);
		await dismissOnboarding(page);
		// A focus during the first load would only join it.
		await expect(repliesButton(page)).toBeVisible();
		includeNew = true;
		await page.evaluate(() => window.dispatchEvent(new Event('focus')));
		const pending = page.getByRole('button', { name: /neuer? Beitr/ });
		await expect(pending).toBeVisible();
		await repliesButton(page).click();
		const panel = page.locator(`#announcement-comments-${ANNOUNCEMENT_ID}`);
		const row = panel.locator('li').first();
		await chooseReplyAction(page, row, /^Antwort bearbeiten:/);
		await row.getByRole('textbox', { name: 'Antwort bearbeiten' }).fill('Gespeicherte Antwort.');
		try {
			await row.getByRole('button', { name: /^Antwort speichern:/ }).click();
			await refreshStarted.promise;
			await expect(row.getByText('Gespeicherte Antwort.', { exact: true })).toBeVisible();
			await page.getByRole('button', { name: 'Schließen' }).click();
			await pending.click();
			// The board repeats the latest reply below its post.
			const board = page.getByRole('list', { name: 'Pinnwand-Beiträge' });
			await expect(board.getByText('Zusätzlicher Beitrag', { exact: true })).toBeVisible();
			await expect(board.getByText('Gespeicherte Antwort.', { exact: true })).toBeVisible();
		} finally {
			refreshGate.resolve();
		}
	});

	for (const colorScheme of ['light', 'dark'] as const) {
		test(`moves focus into comment editor at 320px (${colorScheme})`, async ({ page }) => {
			await page.setViewportSize({ width: 320, height: 844 });
			await page.emulateMedia({ colorScheme });
			await setupMember(page);
			await page.route(`**/api/wg/${FIXTURE_WG.shareCode}/announcements*`, (route) => {
				if (route.request().method() !== 'GET') return route.continue();
				return route.fulfill({ json: { announcements: [announcement()] } });
			});

			await navigateToFeature(page, `/wg/${FIXTURE_WG.shareCode}/pinboard`);
			await dismissOnboarding(page);
			await expect
				.poll(async () =>
					page.locator('html').evaluate((element) => element.classList.contains('dark')),
				)
				.toBe(colorScheme === 'dark');

			await repliesButton(page).focus();
			await page.keyboard.press('Enter');
			const panel = page.locator(`#announcement-comments-${ANNOUNCEMENT_ID}`);
			const row = panel.locator('li').filter({ hasText: 'Diese Antwort lässt sich bearbeiten.' });
			await row.getByRole('button', { name: /^Aktionen für die Antwort:/ }).focus();
			await page.keyboard.press('Enter');
			await page.getByRole('menuitem', { name: /^Antwort bearbeiten:/ }).focus();
			await page.keyboard.press('Enter');

			const editor = row.getByRole('textbox', { name: 'Antwort bearbeiten' });
			await expect(editor).toBeVisible();
			await expect(editor).toBeFocused();
		});
	}

	test('restores saved comment and reply drafts without stealing focus', async ({ page }) => {
		await page.setViewportSize({ width: 320, height: 844 });
		await page.emulateMedia({ colorScheme: 'light' });
		await setupMember(page);
		const draftKey = `manawg:draft:${FIXTURE_WG.shareCode}:${FIXTURE_WG.memberId}:announcement:${ANNOUNCEMENT_ID}`;
		await page.addInitScript(
			({ replyKey, editKey }) => {
				localStorage.setItem(replyKey, JSON.stringify({ content: 'Antwort-Entwurf' }));
				localStorage.setItem(editKey, JSON.stringify({ content: 'Bearbeitungs-Entwurf' }));
			},
			{ replyKey: `${draftKey}:reply`, editKey: `${draftKey}:edit:comment-focus` },
		);
		await page.route(`**/api/wg/${FIXTURE_WG.shareCode}/announcements*`, (route) => {
			if (route.request().method() !== 'GET') return route.continue();
			return route.fulfill({ json: { announcements: [announcement()] } });
		});

		await navigateToFeature(page, `/wg/${FIXTURE_WG.shareCode}/pinboard`);
		await dismissOnboarding(page);
		expect(await page.evaluate((key) => localStorage.getItem(key), `${draftKey}:reply`)).toBe(
			JSON.stringify({ content: 'Antwort-Entwurf' }),
		);
		// The board says that a reply is waiting; the sheet itself never opens unasked.
		await expect(page.getByRole('dialog')).toHaveCount(0);
		await page.getByRole('button', { name: /^1 Antwort, Entwurf: / }).click();
		const panel = page.locator(`#announcement-comments-${ANNOUNCEMENT_ID}`);
		await expect(panel).toBeVisible();
		const row = panel.locator('li').first();
		const editor = row.getByRole('textbox', { name: 'Antwort bearbeiten' });
		await expect(editor).toHaveValue('Bearbeitungs-Entwurf');
		await expect(panel.getByRole('textbox', { name: /^Antwort verfassen:/ })).toHaveValue(
			'Antwort-Entwurf',
		);
		await expect(editor).not.toBeFocused();
	});
});

test.describe('pinboard comment layout', () => {
	skipUnlessFixtures();

	const ANNOUNCEMENT_ID = 'comment-layout';
	const AUTHOR_NAME = 'MaximilianMustermannLangname';
	const OTHER_MEMBER_ID = '0ab8c8f2-5d03-4a84-aadc-4c5d7e8abf55';
	const REPLY_TEXT = 'Ich kümmere mich darum.';
	const LONG_COMMENT =
		'Dieser lange Kommentar bleibt vollständig lesbar und läuft auch bei vergrößertem Text nicht aus der Pinnwand. '.repeat(
			3,
		) + 'UnunterbrochenesKommentarwort'.repeat(6);

	function announcement() {
		return {
			id: ANNOUNCEMENT_ID,
			authorMemberId: FIXTURE_WG.memberId,
			content: 'Langer Kommentar Layout-Test',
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
			comments: [
				{
					id: 'comment-long-name',
					announcementId: ANNOUNCEMENT_ID,
					memberId: OTHER_MEMBER_ID,
					content: LONG_COMMENT,
					createdAt: new Date().toISOString(),
					authorName: AUTHOR_NAME,
					authorColor: null,
				},
				{
					id: 'comment-own',
					announcementId: ANNOUNCEMENT_ID,
					memberId: FIXTURE_WG.memberId,
					content: LONG_COMMENT,
					createdAt: new Date().toISOString(),
					authorName: FIXTURE_WG.memberName,
					authorColor: null,
				},
			],
		};
	}

	for (const width of [320, 360, 390] as const) {
		for (const largeText of [false, true] as const) {
			for (const colorScheme of ['light', 'dark'] as const) {
				if (!inMinimalMatrix({ width, dark: colorScheme === 'dark', large: largeText })) continue;
				test(`keeps pinboard comments usable at ${width}px, ${largeText ? '32px' : 'normal'} text, ${colorScheme}`, async ({
					page,
				}) => {
					await page.setViewportSize({ width, height: 844 });
					await page.emulateMedia({ colorScheme });
					await setupMember(page);
					await page.route(`**/api/wg/${FIXTURE_WG.shareCode}/announcements*`, (route) => {
						if (route.request().method() !== 'GET') return route.continue();
						return route.fulfill({ json: { announcements: [announcement()] } });
					});

					await navigateToFeature(page, `/wg/${FIXTURE_WG.shareCode}/pinboard`);
					await dismissOnboarding(page);
					if (largeText) {
						await page.evaluate(() => {
							document.documentElement.style.setProperty('font-size', '32px', 'important');
						});
					}
					await expect
						.poll(async () =>
							page.locator('html').evaluate((element) => element.classList.contains('dark')),
						)
						.toBe(colorScheme === 'dark');

					await repliesButton(page).focus();
					await page.keyboard.press('Enter');
					const panel = page.locator(`#announcement-comments-${ANNOUNCEMENT_ID}`);
					await expect(panel).toBeVisible();
					const row = panel.locator('li').filter({ hasText: AUTHOR_NAME });
					await expect(row).toBeVisible();

					const geometry = await row.evaluate((element, authorName) => {
						const author = [...element.querySelectorAll('span')].find(
							(span) => span.textContent === authorName,
						);
						if (!author) throw new Error('Comment author name not found');
						const { x, right } = author.getBoundingClientRect();
						return {
							x,
							right,
							scrollWidth: author.scrollWidth,
							clientWidth: author.clientWidth,
							viewportWidth: document.documentElement.clientWidth,
						};
					}, AUTHOR_NAME);
					expect(geometry.viewportWidth).toBe(width);
					expect(geometry.x).toBeGreaterThanOrEqual(0);
					expect(geometry.right).toBeLessThanOrEqual(width + 1);
					expect(geometry.scrollWidth).toBeLessThanOrEqual(geometry.clientWidth + 1);
					const ownRow = panel.locator('li').filter({ hasNotText: AUTHOR_NAME });
					for (const bubble of [row.locator('p'), ownRow.locator('p')]) {
						const metrics = await bubble.evaluate((element) => ({
							x: element.getBoundingClientRect().x,
							right: element.getBoundingClientRect().right,
							clientWidth: element.clientWidth,
							scrollWidth: element.scrollWidth,
						}));
						expect(metrics.x).toBeGreaterThanOrEqual(0);
						expect(metrics.right).toBeLessThanOrEqual(width + 1);
						expect(metrics.scrollWidth).toBeLessThanOrEqual(metrics.clientWidth + 1);
					}

					const menuButton = ownRow.getByRole('button', { name: /^Aktionen für die Antwort:/ });
					await menuButton.focus();
					await page.keyboard.press('Enter');
					const editItem = page.getByRole('menuitem', { name: /^Antwort bearbeiten:/ });
					const removeItem = page.getByRole('menuitem', { name: /^Antwort entfernen:/ });
					for (const action of [editItem, removeItem]) {
						await expect(action).toBeVisible();
						const bounds = await action.boundingBox();
						expect(bounds).not.toBeNull();
						if (bounds) {
							expect(bounds.x).toBeGreaterThanOrEqual(0);
							expect(bounds.x + bounds.width).toBeLessThanOrEqual(width + 1);
						}
					}
					await editItem.focus();
					await page.keyboard.press('Enter');
					await expect(ownRow.getByRole('textbox', { name: 'Antwort bearbeiten' })).toBeVisible();
					await ownRow.getByRole('button', { name: 'Abbrechen', exact: true }).click();

					const replyInput = panel.getByRole('textbox', { name: /^Antwort verfassen:/ });
					await expect(replyInput).toBeVisible();
					await replyInput.fill(REPLY_TEXT);
					const sendReply = panel.getByRole('button', { name: 'Senden', exact: true });
					await expect(sendReply).toBeEnabled();
					const replyBounds = await sendReply.boundingBox();
					expect(replyBounds).not.toBeNull();
					if (replyBounds) expect(replyBounds.x + replyBounds.width).toBeLessThanOrEqual(width + 1);
				});
			}
		}
	}
});

test.describe('pinboard refresh', () => {
	skipUnlessFixtures();
	test.use({ serviceWorkers: 'block' });

	const SHARE_CODE = FIXTURE_WG.shareCode;
	const MEMBER_ID = FIXTURE_WG.memberId;

	function announcement(id: string, content: string, comments: Record<string, unknown>[] = []) {
		return {
			id,
			authorMemberId: MEMBER_ID as string,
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
			comments,
		};
	}

	function createRequestGate() {
		let markStarted: () => void = () => {};
		let release: () => void = () => {};
		const started = new Promise<void>((resolve) => {
			markStarted = resolve;
		});
		const gate = new Promise<void>((resolve) => {
			release = resolve;
		});
		return { started, gate, markStarted, release };
	}

	test('keeps the pinboard loading skeleton within a 320px viewport at 200% text', async ({
		page,
	}) => {
		await page.setViewportSize({ width: 320, height: 720 });
		await setupMember(page);

		let initialReadPending = true;
		const initialRead = createRequestGate();
		await page.route(`**/api/wg/${SHARE_CODE}/announcements*`, async (route) => {
			if (route.request().method() !== 'GET') return route.continue();
			if (initialReadPending) {
				initialReadPending = false;
				initialRead.markStarted();
				await initialRead.gate;
			}
			return route.fulfill({ json: { announcements: [] } });
		});

		await navigateToFeature(page, `/wg/${SHARE_CODE}/pinboard`);
		await dismissOnboarding(page);
		await initialRead.started;

		const skeleton = page.getByLabel('Pinnwand wird geladen');
		await expect(skeleton).toBeVisible();
		await page.evaluate(() => {
			document.documentElement.style.setProperty('font-size', '200%', 'important');
		});
		const geometry = await skeleton.evaluate((root) => {
			const viewportWidth = document.documentElement.clientWidth;
			return {
				viewportWidth,
				rootFontSize: getComputedStyle(document.documentElement).fontSize,
				elements: [...root.querySelectorAll('*')]
					.filter((element) => element.getBoundingClientRect().right > viewportWidth + 0.5)
					.map((element) => ({
						className: element.className.toString(),
						left: element.getBoundingClientRect().left,
						right: element.getBoundingClientRect().right,
					})),
			};
		});
		initialRead.release();
		await expect(geometry.viewportWidth).toBe(320);
		await expect(geometry.rootFontSize).toBe('32px');
		await expect(geometry.elements).toEqual([]);
	});

	test('shows refresh error while cached pinboard posts stay visible', async ({ page }) => {
		await setupMember(page);
		let phase: 'startup' | 'controlled' = 'startup';
		let failReads = false;
		let failedReads = 0;
		let initialReadPending = true;
		const initialRead = createRequestGate();
		const cached = announcement('post-cached', 'Cache-Beitrag');
		await page.route(`**/api/wg/${SHARE_CODE}/announcements*`, async (route) => {
			if (route.request().method() !== 'GET') return route.continue();
			if (initialReadPending) {
				initialReadPending = false;
				initialRead.markStarted();
				await initialRead.gate;
			}
			if (phase === 'startup') {
				return route.fulfill({ json: { announcements: [cached] } });
			}
			if (failReads) {
				failedReads += 1;
				return route.fulfill({ status: 503, json: { error: 'service_unavailable' } });
			}
			return route.fulfill({ json: { announcements: [cached] } });
		});

		await navigateToFeature(page, `/wg/${SHARE_CODE}/pinboard`);
		await dismissOnboarding(page);
		await initialRead.started;
		initialRead.release();
		await expect(page.getByText('Cache-Beitrag', { exact: true })).toBeVisible();
		await page.bringToFront();
		await page.waitForLoadState('networkidle');

		phase = 'controlled';
		failReads = true;
		await page.evaluate(() => window.dispatchEvent(new Event('focus')));
		await expect.poll(() => failedReads).toBeGreaterThanOrEqual(1);
		const retry = page.getByRole('button', { name: 'Pinnwand erneut laden' });
		await expect(retry).toBeVisible();
		await expect(page.getByText('Cache-Beitrag', { exact: true })).toBeVisible();
		failReads = false;
		await retry.click();
		await expect(retry).toBeHidden();
		await expect(page.getByText('Cache-Beitrag', { exact: true })).toBeVisible();
	});

	test('removes a cached pinboard post missing from the focus refresh', async ({ page }) => {
		await setupMember(page);
		let removeOnNextRead = false;
		let changedReads = 0;
		let initialReadPending = true;
		const initialRead = createRequestGate();
		const retained = announcement('post-retained', 'Bleibt sichtbar');
		const deleted = announcement('post-deleted', 'Serverseitig gelöscht');
		await page.route(`**/api/wg/${SHARE_CODE}/announcements*`, async (route) => {
			if (route.request().method() !== 'GET') return route.continue();
			if (initialReadPending) {
				initialReadPending = false;
				initialRead.markStarted();
				await initialRead.gate;
			}
			// Once the server deleted the post it stays deleted for every later read
			// (a focus can trigger more than one refresh).
			if (removeOnNextRead || changedReads > 0) {
				if (removeOnNextRead) changedReads += 1;
				removeOnNextRead = false;
				return route.fulfill({ json: { announcements: [retained] } });
			}
			return route.fulfill({
				json: { announcements: [retained, deleted] },
			});
		});

		await navigateToFeature(page, `/wg/${SHARE_CODE}/pinboard`);
		await dismissOnboarding(page);
		await initialRead.started;
		initialRead.release();
		await expect(page.getByText('Bleibt sichtbar', { exact: true })).toBeVisible();
		await expect(page.getByText('Serverseitig gelöscht', { exact: true })).toBeVisible();

		removeOnNextRead = true;
		await page.evaluate(() => window.dispatchEvent(new Event('focus')));
		await expect.poll(() => changedReads).toBe(1);
		await expect(page.getByText('Serverseitig gelöscht', { exact: true })).toBeHidden();
		await expect(page.getByText('Bleibt sichtbar', { exact: true })).toBeVisible();
	});

	test('does not resurrect a deleted post after two pending refreshes', async ({ page }) => {
		await setupMember(page);
		let phase: 'startup' | 'controlled' = 'startup';
		let nextRefresh: ReturnType<typeof announcement>[] | null = null;
		let refreshReads = 0;
		let markSecondRefreshFulfilled: () => void = () => {};
		const secondRefreshFulfilled = new Promise<void>((resolve) => {
			markSecondRefreshFulfilled = resolve;
		});
		let initialReadPending = true;
		const initialRead = createRequestGate();
		const retained = announcement('post-retained-after-refresh', 'Beitrag A');
		const deleted = {
			...announcement('post-deleted-after-refresh', 'Beitrag B gelöscht'),
			authorMemberId: 'member-other',
		};
		await page.route(`**/api/wg/${SHARE_CODE}/announcements*`, async (route) => {
			if (route.request().method() !== 'GET') return route.continue();
			if (initialReadPending) {
				initialReadPending = false;
				initialRead.markStarted();
				await initialRead.gate;
			}
			if (phase === 'startup') {
				return route.fulfill({ json: { announcements: [retained] } });
			}
			if (nextRefresh) {
				const response = nextRefresh;
				nextRefresh = null;
				refreshReads += 1;
				await route.fulfill({ json: { announcements: response } });
				if (refreshReads === 2) markSecondRefreshFulfilled();
				return;
			}
			return route.fulfill({ json: { announcements: [retained] } });
		});

		await navigateToFeature(page, `/wg/${SHARE_CODE}/pinboard`);
		await dismissOnboarding(page);
		await initialRead.started;
		initialRead.release();
		await expect(page.getByText('Beitrag A', { exact: true })).toBeVisible();
		await page.bringToFront();
		await page.waitForLoadState('networkidle');

		phase = 'controlled';
		const pendingButton = page.getByRole('button', { name: /neuer? Beitr/ });
		nextRefresh = [retained, deleted];
		await page.evaluate(() => window.dispatchEvent(new Event('focus')));
		await expect.poll(() => refreshReads).toBe(1);
		await expect(pendingButton).toBeVisible();

		nextRefresh = [retained];
		await page.evaluate(() => window.dispatchEvent(new Event('focus')));
		await expect.poll(() => refreshReads).toBe(2);
		await secondRefreshFulfilled;
		await expect(pendingButton).toBeHidden();
		await expect(page.getByText('Beitrag A', { exact: true })).toBeVisible();
		await expect(page.getByText('Beitrag B gelöscht', { exact: true })).toBeHidden();
	});

	test('comment delete requires confirmation and only removes the comment once confirmed', async ({
		page,
	}) => {
		await setupMember(page);
		const post = announcement('post-with-comment', 'Beitrag mit Kommentar', [
			{
				id: 'comment-1',
				announcementId: 'post-with-comment',
				memberId: MEMBER_ID,
				content: 'Testkommentar',
				createdAt: new Date().toISOString(),
				authorName: 'Jonas',
				authorColor: null,
			},
		]);
		let deleteRequests = 0;
		await page.route(`**/api/wg/${SHARE_CODE}/announcements*`, async (route) => {
			if (route.request().method() !== 'GET') return route.continue();
			return route.fulfill({ json: { announcements: [post] } });
		});
		await page.route(
			`**/api/wg/${SHARE_CODE}/announcements/post-with-comment/comments/comment-1`,
			async (route) => {
				if (route.request().method() !== 'DELETE') return route.continue();
				deleteRequests += 1;
				post.comments = [];
				return route.fulfill({ json: {} });
			},
		);

		await navigateToFeature(page, `/wg/${SHARE_CODE}/pinboard`);
		await dismissOnboarding(page);
		await expect(page.getByText('Beitrag mit Kommentar', { exact: true })).toBeVisible();

		await repliesButton(page).click();
		const panel = page.locator('#announcement-comments-post-with-comment');
		const row = panel.locator('li').first();
		await expect(row.getByText('Testkommentar', { exact: true })).toBeVisible();
		await chooseReplyAction(page, row, /^Antwort entfernen: Testkommentar/);

		const dialog = page.getByRole('alertdialog', { name: 'Antwort entfernen?' });
		await expect(dialog).toBeVisible();
		await expect(row.getByText('Testkommentar', { exact: true })).toBeVisible();

		// Cancel keeps the comment and never calls the API.
		await dialog.getByRole('button', { name: 'Abbrechen' }).click();
		await expect(dialog).toBeHidden();
		await expect(row.getByText('Testkommentar', { exact: true })).toBeVisible();
		expect(deleteRequests).toBe(0);

		// Confirming removes the comment and calls the delete endpoint exactly once.
		await chooseReplyAction(page, row, /^Antwort entfernen: Testkommentar/);
		await expect(dialog).toBeVisible();
		await dialog.getByRole('button', { name: /Antwort entfernen bestätigen/ }).click();
		await expect.poll(() => deleteRequests).toBe(1);
		await expect(page.getByText('Testkommentar', { exact: true })).toHaveCount(0);
	});

	test('returns focus to the create button after posting', async ({ page }) => {
		await setupMember(page);
		await page.route(`**/api/wg/${SHARE_CODE}/announcements*`, async (route) => {
			if (route.request().method() === 'POST') {
				return route.fulfill({
					status: 201,
					json: { announcement: announcement('new-post', 'Hallo') },
				});
			}
			return route.fulfill({ json: { announcements: [] } });
		});
		await navigateToFeature(page, `/wg/${SHARE_CODE}/pinboard`);
		await dismissOnboarding(page);
		await page.getByRole('button', { name: 'Beitrag hinzufügen' }).click();
		await page.getByLabel('Beitragstext').fill('Hallo');
		await page.getByRole('button', { name: 'Posten', exact: true }).click();
		await expect(page.getByRole('button', { name: 'Beitrag hinzufügen' })).toBeFocused();
	});

	// The menu handed its click event to the form as the kind of the post, so sending never ended.
	test('posts from the create menu of the start page', async ({ page }) => {
		await setupMember(page);
		const sent: unknown[] = [];
		await page.route(`**/api/wg/${SHARE_CODE}/announcements*`, async (route) => {
			if (route.request().method() !== 'POST')
				return route.fulfill({ json: { announcements: [] } });
			sent.push(route.request().postDataJSON());
			return route.fulfill({
				status: 201,
				json: { announcement: announcement('from-start', 'Hallo') },
			});
		});
		await navigateToFeature(page, `/wg/${SHARE_CODE}`);
		await dismissOnboarding(page);
		await openFromCreateMenu(page, 'Beitrag');
		await page.getByLabel('Beitragstext').fill('Hallo');
		await page.getByRole('button', { name: 'Posten', exact: true }).click();
		await expect.poll(() => sent).toMatchObject([{ kind: 'info', content: 'Hallo' }]);
		await expect(page.getByLabel('Beitragstext')).toBeHidden();
	});
});

test.describe('Wi-Fi template from the start page', () => {
	skipUnlessFixtures();

	test('posting it pins the post, drops the empty field and leaves the form closed', async ({
		page,
	}) => {
		let sent: Record<string, unknown> | undefined;
		await setupMember(page);
		await page.route(`**/api/wg/${FIXTURE_WG.shareCode}/announcements*`, (route) => {
			if (route.request().method() !== 'POST') return route.fallback();
			sent = route.request().postDataJSON() as Record<string, unknown>;
			return route.fulfill({ json: { announcement: { id: 'wifi' }, warning: null } });
		});
		await navigateToFeature(page, `/wg/${FIXTURE_WG.shareCode}/pinboard?info=wifi`);
		const text = page.getByRole('textbox', { name: 'Beitragstext' });
		await expect(text).toHaveValue('WLAN\nName: \nPasswort: ');
		await text.fill('WLAN\nName: Hof\nPasswort: ');
		await page.getByRole('button', { name: 'Posten', exact: true }).click();
		await expect(page.getByText('Beitrag veröffentlicht.')).toBeVisible();
		// Emptying the form once brought the template back and opened it again.
		await expect(page.getByRole('dialog')).toHaveCount(0);
		expect(sent).toMatchObject({ content: 'WLAN\nName: Hof', kind: 'info', pinned: true });
	});
});
