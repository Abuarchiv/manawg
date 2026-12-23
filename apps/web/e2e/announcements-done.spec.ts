// Noticeboard (announcements): done posts leave the board and can be brought back.

import { expect, test } from '@playwright/test';
import type { Announcement } from '../src/features/announcements/components/announcement-types';
import {
	dismissOnboarding,
	FIXTURE_WG,
	inMinimalMatrix,
	navigateToFeature,
	setupMember,
	skipUnlessFixtures,
} from './support/helpers';

test.describe('pinboard done posts', () => {
	skipUnlessFixtures();

	const SHARE_CODE = FIXTURE_WG.shareCode;
	const MEMBER_ID = FIXTURE_WG.memberId;

	function announcement(
		id: string,
		content: string,
		extra: Partial<Announcement> = {},
	): Announcement {
		return {
			id,
			authorMemberId: MEMBER_ID,
			content,
			imageUrl: null,
			kind: 'question',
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
			...extra,
		};
	}

	const openPost = announcement('archive-open', 'Offene Frage');
	const resolvedPost = announcement('archive-resolved', 'Geklärte Frage', {
		status: 'resolved',
		resolvedAt: '2026-09-20T09:00:00.000Z',
		resolvedByMemberId: MEMBER_ID,
		createdAt: '2026-09-20T08:00:00.000Z',
	});
	const staleInfo = announcement('archive-stale-info', 'Alte Info', {
		kind: 'info',
		createdAt: '2026-08-01T08:00:00.000Z',
	});

	for (const colorScheme of ['light', 'dark'] as const) {
		for (const rootFontSize of ['16px', '32px'] as const) {
			const textScale = rootFontSize === '32px' ? '200%' : 'normal';
			for (const width of [320, 390]) {
				if (!inMinimalMatrix({ width, dark: colorScheme === 'dark', large: textScale === '200%' }))
					continue;
				test(`done posts stay off the board at ${width}px, ${colorScheme} mode, and ${textScale} text`, async ({
					page,
				}) => {
					await page.setViewportSize({ width, height: 800 });
					await page.emulateMedia({ colorScheme });
					await setupMember(page);
					await page.route(`**/api/wg/${SHARE_CODE}/announcements*`, (route) =>
						route.request().method() === 'GET'
							? route.fulfill({ json: { announcements: [openPost, resolvedPost, staleInfo] } })
							: route.continue(),
					);

					await navigateToFeature(page, `/wg/${SHARE_CODE}/pinboard`);
					await dismissOnboarding(page);
					await page.evaluate((fontSize) => {
						document.documentElement.style.setProperty('font-size', fontSize, 'important');
					}, rootFontSize);

					const board = page.getByRole('list', { name: 'Pinnwand-Beiträge' });
					await expect(board.getByText('Offene Frage')).toBeVisible();
					await expect(page.getByText('Geklärte Frage')).toHaveCount(0);
					await expect(page.getByText('Alte Info')).toHaveCount(0);
					await expect(page.getByRole('button', { name: /Geklärt & älter/ })).toHaveCount(0);
					expect(
						await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
					).toBe(true);
				});
			}
		}
	}

	test('a hash link to a done post explains that it left the board', async ({ page }) => {
		await setupMember(page);
		await page.route(`**/api/wg/${SHARE_CODE}/announcements*`, (route) =>
			route.request().method() === 'GET'
				? route.fulfill({ json: { announcements: [openPost, resolvedPost] } })
				: route.continue(),
		);

		await navigateToFeature(page, `/wg/${SHARE_CODE}/pinboard#announcement-archive-resolved`);
		await dismissOnboarding(page);

		await expect(
			page.getByText(
				'Dieser Beitrag ist geklärt oder abgehakt und steht nicht mehr auf der Pinnwand.',
			),
		).toBeVisible();
		await expect(page.locator('li#announcement-archive-resolved')).toHaveCount(0);
	});

	test('Geklärt removes an open question from the board and can be undone', async ({ page }) => {
		await setupMember(page);
		let current = openPost;
		const patches: unknown[] = [];
		await page.route(`**/api/wg/${SHARE_CODE}/announcements**`, async (route) => {
			const request = route.request();
			if (request.method() === 'GET') {
				return route.fulfill({ json: { announcements: [current] } });
			}
			if (request.method() === 'PATCH') {
				const body = request.postDataJSON() as { status: Announcement['status'] };
				patches.push(body);
				current =
					body.status === 'open'
						? openPost
						: {
								...openPost,
								status: 'resolved',
								resolvedAt: new Date().toISOString(),
								resolvedByMemberId: MEMBER_ID,
							};
				return route.fulfill({ json: { announcement: current, warning: null } });
			}
			return route.continue();
		});

		await navigateToFeature(page, `/wg/${SHARE_CODE}/pinboard`);
		await dismissOnboarding(page);
		const board = page.getByRole('list', { name: 'Pinnwand-Beiträge' });
		await expect(board.getByText('Offene Frage')).toBeVisible();

		await page.getByRole('button', { name: 'Als geklärt markieren: Offene Frage' }).click();

		await expect.poll(() => patches).toEqual([{ status: 'resolved' }]);
		await expect(page.getByText('Nichts Offenes')).toBeVisible();
		await expect(page.getByText('Offene Frage')).toHaveCount(0);
		await expect(page.getByRole('button', { name: /Geklärt & älter/ })).toHaveCount(0);

		await page.getByRole('button', { name: 'Rückgängig' }).click();
		await expect.poll(() => patches).toEqual([{ status: 'resolved' }, { status: 'open' }]);
		await expect(board.getByText('Offene Frage')).toBeVisible();
	});

	test('an empty board starts a post of the chosen kind', async ({ page }) => {
		await setupMember(page);
		await page.route(`**/api/wg/${SHARE_CODE}/announcements*`, (route) =>
			route.request().method() === 'GET'
				? route.fulfill({ json: { announcements: [] } })
				: route.continue(),
		);
		await navigateToFeature(page, `/wg/${SHARE_CODE}/pinboard`);
		await dismissOnboarding(page);
		await page.getByRole('button', { name: /^Um Hilfe bitten/ }).click();
		const composer = page.getByRole('dialog', { name: 'Neuer Beitrag' });
		await expect(composer.getByRole('button', { name: 'Bitte', exact: true })).toHaveAttribute(
			'aria-pressed',
			'true',
		);
	});
});
