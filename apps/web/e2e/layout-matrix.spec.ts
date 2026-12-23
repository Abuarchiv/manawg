// Mobile layout matrix at 320px / 200% text.
// Why: Phone-only product; nothing may overflow at the smallest supported viewport.

import { expect, type Locator, type Page, test } from '@playwright/test';
import {
	dismissOnboarding,
	FIXTURE_WG,
	navigateToFeature,
	setupMember,
	skipUnlessFixtures,
} from './support/helpers';

test.describe('mobile layout matrix', () => {
	skipUnlessFixtures();
	test.setTimeout(120_000);
	test.use({ hasTouch: true, isMobile: true });

	const SHARE_CODE = FIXTURE_WG.shareCode;
	const MEMBER_ID = FIXTURE_WG.memberId;
	const WG_ID = FIXTURE_WG.id;
	type LayoutRoute = 'home' | 'chores' | 'shopping' | 'supplies';
	const LONG_INVENTORY_NAME = 'Spülmaschinenreinigung mit Entkalkung und gründlicher Küchenhygiene';

	function fixtureBerlinTodayAtNoon(): string {
		const parts = new Intl.DateTimeFormat('en-US', {
			timeZone: 'Europe/Berlin',
			year: 'numeric',
			month: '2-digit',
			day: '2-digit',
		}).formatToParts(new Date());
		const value = (type: string) => parts.find((part) => part.type === type)?.value;
		const year = value('year');
		const month = value('month');
		const day = value('day');
		if (!year || !month || !day) throw new Error('Could not determine the Berlin fixture date');
		return `${year}-${month}-${day}T12:00:00.000Z`;
	}

	const FIXTURE_DUE_AT = fixtureBerlinTodayAtNoon();

	const shoppingItems = [
		{
			id: 'shopping-open',
			addedByMemberId: MEMBER_ID,
			name: 'Ungesüßte Hafermilch',
			quantity: '1 Packung',
			boughtAt: null,
			boughtByMemberId: null,
			createdAt: '2026-09-20T08:00:00.000Z',
		},
		{
			id: 'shopping-done',
			addedByMemberId: MEMBER_ID,
			name: 'Vollkornnudeln',
			quantity: '2 Packungen',
			boughtAt: '2026-09-20T09:00:00.000Z',
			boughtByMemberId: MEMBER_ID,
			createdAt: '2026-09-20T09:01:00.000Z',
		},
	];

	const inventoryItems = [
		{
			id: 'inventory-milk',
			wgId: WG_ID,
			name: LONG_INVENTORY_NAME,
			quantity: 1,
			unit: 'piece',
			threshold: 1,
			category: 'kitchen',
			lastDecrementedAt: null,
			decrementCount30d: 0,
			createdAt: '2026-09-20T08:00:00.000Z',
			updatedAt: '2026-09-20T08:00:00.000Z',
		},
		{
			id: 'inventory-paper',
			wgId: WG_ID,
			name: 'Recycling Toilettenpapier',
			quantity: 4,
			unit: 'roll',
			threshold: 2,
			category: 'bathroom',
			lastDecrementedAt: null,
			decrementCount30d: 0,
			createdAt: '2026-09-20T08:01:00.000Z',
			updatedAt: '2026-09-20T08:01:00.000Z',
		},
	];

	const chores = [
		{
			id: 'chore-bath',
			title: 'Bad putzen',
			intervalDays: 7,
			recurrenceType: 'days' as const,
			nextDueAt: FIXTURE_DUE_AT,
			assignedMemberId: MEMBER_ID,
			lastCompletedAt: null,
			lastCompletedByName: null,
			openGapCountForAssignee: 0,
		},
	];

	const dashboardData = {
		balances: [
			{
				memberId: MEMBER_ID,
				memberName: 'Jonas',
				color: '#6d5efc',
				currency: 'EUR',
				paidCents: 3290,
				owedCents: 0,
				balanceCents: 3290,
			},
		],
		spendByDay: [],
		totalSpendByCurrency: { EUR: 3290 },
		weekSpendByCurrency: { EUR: 3290 },
		monthSpendByCurrency: { EUR: 3290 },
		openShoppingCount: 1,
		openShoppingTop: ['Ungesüßte Hafermilch'],
		dueChores: [
			{
				id: 'chore-bath',
				title: 'Bad putzen',
				assignedMemberId: MEMBER_ID,
				assignedMemberName: 'Jonas',
				assignedColor: '#6d5efc',
				nextDueAt: FIXTURE_DUE_AT,
				overdue: false,
			},
		],
		activity: [
			{
				kind: 'expense',
				timestamp: '2026-09-21T08:00:00.000Z',
				memberName: 'Jonas',
				text: 'Internet',
				amountCents: 3290,
			},
		],
		myOpenAnnouncements: [],
		dueRecurringExpenses: [],
		absentMembers: [],
		setup: {
			choreCount: 1,
			hasExpense: true,
			hasShoppingItem: true,
			hasAnnouncement: false,
			notificationsEnabled: true,
		},
	};

	async function mockLayoutApis(page: Page): Promise<void> {
		await page.route(`**/api/wg/${SHARE_CODE}/dashboard*`, (route) => {
			if (route.request().method() !== 'GET') return route.continue();
			return route.fulfill({ json: dashboardData });
		});
		await page.route(`**/api/wg/${SHARE_CODE}/shopping*`, (route) => {
			if (route.request().method() !== 'GET') return route.continue();
			return route.fulfill({ json: { items: shoppingItems } });
		});
		await page.route(`**/api/wg/${SHARE_CODE}/inventory*`, (route) => {
			if (route.request().method() !== 'GET') return route.continue();
			return route.fulfill({ json: { items: inventoryItems, grouped: {} } });
		});
		await page.route(`**/api/wg/${SHARE_CODE}/chores*`, (route) => {
			if (route.request().method() !== 'GET') return route.continue();
			return route.fulfill({ json: { chores } });
		});
		await page.route(`**/api/wg/${SHARE_CODE}/absences*`, (route) => {
			if (route.request().method() !== 'GET') return route.continue();
			return route.fulfill({ json: { absences: [] } });
		});
	}

	async function assertNav(page: Page, width: number) {
		const nav = page.locator('nav[data-app-chrome]').last();
		const navBox = await measureBox(nav);
		expect(navBox).not.toBeNull();
		if (!navBox) throw new Error('bottom navigation is missing');
		expect(navBox.x).toBeGreaterThanOrEqual(0);
		expect(navBox.x + navBox.width).toBeLessThanOrEqual(width + 1);

		const labels = ['Start', 'Putzplan', 'Einkauf', 'Geld', 'WG'] as const;
		expect(await nav.getByRole('link').count()).toBe(labels.length);
		for (const label of labels) {
			// A badge count may follow a tab's name.
			const link = nav.getByRole('link', { name: new RegExp(`^${label}\\b`) });
			await expect(link).toHaveCount(1);
			const linkBox = await link.boundingBox();
			const labelNode = link.getByText(label, { exact: true });
			const labelBox = await labelNode.boundingBox();
			const labelMetrics = await labelNode.evaluate((element) => {
				const style = getComputedStyle(element);
				return {
					lineHeight: Number.parseFloat(style.lineHeight),
					height: element.getBoundingClientRect().height,
					scrollWidth: element.scrollWidth,
					clientWidth: element.clientWidth,
				};
			});
			expect(linkBox).not.toBeNull();
			expect(labelBox).not.toBeNull();
			if (!linkBox || !labelBox) continue;
			expect(linkBox.width).toBeGreaterThanOrEqual(44);
			expect(linkBox.height).toBeGreaterThanOrEqual(44);
			expect(labelMetrics.height).toBeLessThanOrEqual(labelMetrics.lineHeight + 1);
			expect(labelMetrics.scrollWidth).toBeLessThanOrEqual(labelMetrics.clientWidth + 1);
			expect(labelBox.x).toBeGreaterThanOrEqual(linkBox.x);
			expect(labelBox.x + labelBox.width).toBeLessThanOrEqual(linkBox.x + linkBox.width + 1);
		}
		return { nav, navBox };
	}

	async function measureBox(locator: Locator) {
		if ((await locator.count()) !== 1) return null;
		return locator.evaluate((element) => {
			const box = element.getBoundingClientRect();
			return {
				x: box.x,
				y: box.y,
				width: box.width,
				height: box.height,
				scrollWidth: element.scrollWidth,
				clientWidth: element.clientWidth,
			};
		});
	}

	async function assertWholeWordsOnSingleLines(text: Locator, words: string[]): Promise<void> {
		const wordLines = await text.evaluate((element, expectedWords) => {
			const textNode = [...element.childNodes].find((node) => node.nodeType === Node.TEXT_NODE);
			if (!textNode) throw new Error('layout title text node missing');
			const value = textNode.textContent ?? '';
			const own = element.getBoundingClientRect();
			const container = element.closest('[data-slot="item-title"]')?.getBoundingClientRect() ?? own;
			const bounds = {
				left: Math.max(own.left, container.left),
				right: Math.min(own.right, container.right),
				top: Math.max(own.top, container.top),
				bottom: Math.min(own.bottom, container.bottom),
			};
			const lineHeight = Number.parseFloat(getComputedStyle(element).lineHeight);
			return expectedWords.map((word) => {
				const start = value.indexOf(word);
				if (start < 0) throw new Error(`layout title word missing: ${word}`);
				const range = document.createRange();
				range.setStart(textNode, start);
				range.setEnd(textNode, start + word.length);
				const rect = range.getBoundingClientRect();
				return {
					word,
					lineCount: range.getClientRects().length,
					left: rect.left,
					right: rect.right,
					top: rect.top,
					bottom: rect.bottom,
					boxLeft: bounds.left,
					boxRight: bounds.right,
					boxTop: bounds.top,
					boxBottom: bounds.bottom,
					// A tight line height lets the letters' own box stand out above and below.
					leading: Math.max(0, rect.height - lineHeight) / 2,
				};
			});
		}, words);
		for (const word of wordLines) {
			expect(word.lineCount, word.word).toBe(1);
			expect(word.left, word.word).toBeGreaterThanOrEqual(word.boxLeft - 1);
			expect(word.right, word.word).toBeLessThanOrEqual(word.boxRight + 1);
			expect(word.top, word.word).toBeGreaterThanOrEqual(word.boxTop - word.leading - 1);
			expect(word.bottom, word.word).toBeLessThanOrEqual(word.boxBottom + word.leading + 1);
		}
	}

	function expectRectsNotToOverlap(
		first: { x: number; y: number; width: number; height: number },
		second: { x: number; y: number; width: number; height: number },
	): void {
		expect(
			first.x < second.x + second.width &&
				first.x + first.width > second.x &&
				first.y < second.y + second.height &&
				first.y + first.height > second.y,
		).toBe(false);
	}

	async function assertInventoryModal(page: Page, width: number): Promise<void> {
		expect(await page.evaluate(() => window.innerWidth)).toBe(width);
		await expect(page.getByRole('heading', { name: 'Neuer Vorrat' })).toBeVisible();
		// The name takes the line; the other values sit at the end of their rows.
		for (const [label, control, minWidth] of [
			['Name', page.locator('#inventory-name'), 140],
			['Menge', page.locator('#inventory-qty'), 44],
			['Nachkaufen ab', page.locator('#inventory-threshold'), 44],
			['Einheit', page.locator('#inventory-unit'), 44],
			['Kategorie', page.locator('#inventory-category'), 44],
		] as const) {
			const box = await measureBox(control);
			expect(box).not.toBeNull();
			if (!box) continue;
			expect(box.width, label).toBeGreaterThanOrEqual(minWidth);
			expect(box.x + box.width, label).toBeLessThanOrEqual(width - 16 + 1);
			expect(box.height, label).toBeGreaterThanOrEqual(44);
		}
		const help = page.getByText(
			'Sinkt der Bestand auf 1 Stück, kommt der Vorrat auf die Einkaufsliste.',
			{ exact: true },
		);
		const helpBox = await measureBox(help);
		expect(helpBox).not.toBeNull();
		if (helpBox) {
			expect(helpBox.x).toBeGreaterThanOrEqual(16);
			expect(helpBox.x + helpBox.width).toBeLessThanOrEqual(width - 16 + 1);
		}
		for (const [label, minWidth] of [
			['Schließen', 40],
			['Vorrat speichern', 200],
		] as const) {
			const button = page.getByRole('button', { name: label, exact: true });
			const box = await measureBox(button);
			expect(box).not.toBeNull();
			if (!box) continue;
			expect(box.width).toBeGreaterThanOrEqual(minWidth);
			// Buttons stay 36px visually; the ::after layer carries the 44px hit area.
			const hitHeight = await button.evaluate(
				(el) => Number.parseFloat(getComputedStyle(el, '::after').height) || 0,
			);
			expect(Math.max(box.height, hitHeight)).toBeGreaterThanOrEqual(44);
			expect(box.x + box.width).toBeLessThanOrEqual(width - 16 + 1);
			// The hit area of the round close button counts as its scroll width.
			if (label === 'Vorrat speichern')
				expect(box.scrollWidth).toBeLessThanOrEqual(box.clientWidth + 1);
		}
	}

	async function assertViewportLayout(page: Page, route: LayoutRoute): Promise<void> {
		const viewportWidth = page.viewportSize()?.width ?? 320;
		const metrics = await page.evaluate(() => ({
			innerWidth: window.innerWidth,
			scrollWidth: document.documentElement.scrollWidth,
		}));
		expect(metrics.innerWidth).toBe(viewportWidth);
		const overflow = await page.evaluate(() =>
			[...document.querySelectorAll<HTMLElement>('*')]
				.map((element) => ({
					tag: element.tagName,
					id: element.id,
					slot: element.dataset.slot,
					className: element.className,
					rect: element.getBoundingClientRect().toJSON(),
				}))
				.filter(({ rect }) => rect.left < -1 || rect.right > window.innerWidth + 1)
				.slice(0, 10),
		);
		expect(
			metrics.scrollWidth,
			`${route} overflow: ${JSON.stringify(overflow)}`,
		).toBeLessThanOrEqual(viewportWidth);
		const { nav } = await assertNav(page, viewportWidth);

		if (route === 'shopping') {
			const input = await page.locator('#shopping-name').boundingBox();
			const submit = await page.getByRole('button', { name: 'Artikel hinzufügen' }).boundingBox();
			expect(input).not.toBeNull();
			expect(submit).not.toBeNull();
			if (input && submit) {
				// A single input row; at 200% the icon action wraps below it.
				expect(input.width).toBeGreaterThanOrEqual(200);
				expect(input.height).toBeGreaterThanOrEqual(44);
				expect(submit.height).toBeGreaterThanOrEqual(44);
				expect(submit.x + submit.width).toBeLessThanOrEqual(viewportWidth - 16 + 1);
			}
			const row = page.locator('[data-shopping-row]').first();
			const title = row.locator('[data-slot="item-title"]');
			const actions = row.locator('[data-slot="item-actions"]');
			const rowBox = await row.boundingBox();
			const titleBox = await title.boundingBox();
			const actionsBox = await actions.boundingBox();
			expect(rowBox).not.toBeNull();
			expect(titleBox).not.toBeNull();
			expect(actionsBox).not.toBeNull();
			if (rowBox && titleBox && actionsBox) {
				const wordLines = await title.evaluate((element) => {
					const textNode = [...element.childNodes].find((node) => node.nodeType === Node.TEXT_NODE);
					if (!textNode) throw new Error('shopping title text node missing');
					const value = textNode.textContent ?? '';
					return ['Ungesüßte', 'Hafermilch'].map((word) => {
						const start = value.indexOf(word);
						const range = document.createRange();
						range.setStart(textNode, start);
						range.setEnd(textNode, start + word.length);
						return { word, lineCount: range.getClientRects().length };
					});
				});
				for (const word of wordLines) expect(word.lineCount, word.word).toBe(1);
				// Name and actions never overlap: side by side or (at large font sizes) stacked.
				expect(
					titleBox.x + titleBox.width <= actionsBox.x + 1 ||
						titleBox.y + titleBox.height <= actionsBox.y + 1,
				).toBe(true);
				expect(actionsBox.x + actionsBox.width).toBeLessThanOrEqual(rowBox.x + rowBox.width);
			}
		} else if (route === 'supplies') {
			const place = page.locator('[data-inventory-item]').filter({ hasText: LONG_INVENTORY_NAME });
			const name = place.locator(`span[title="${LONG_INVENTORY_NAME}"]`);
			for (const element of [place, name]) {
				const metrics = await element.evaluate((node) => ({
					clientWidth: node.clientWidth,
					scrollWidth: node.scrollWidth,
				}));
				expect(metrics.scrollWidth).toBeLessThanOrEqual(metrics.clientWidth + 1);
			}
			await expect(name).toHaveText(LONG_INVENTORY_NAME);
			const add = page.getByRole('button', { name: `Auf die Liste: ${LONG_INVENTORY_NAME}` });
			await expect(add).toBeVisible();
			const placeBox = await place.boundingBox();
			const addBox = await add.boundingBox();
			expect(placeBox).not.toBeNull();
			expect(addBox).not.toBeNull();
			if (placeBox && addBox) {
				expect(placeBox.x).toBeGreaterThanOrEqual(16);
				// Without a ground of its own only the words of the button line up with the name above.
				expect(addBox.x).toBeGreaterThanOrEqual(12);
				for (const box of [placeBox, addBox]) {
					expect(box.x + box.width).toBeLessThanOrEqual(viewportWidth - 16 + 1);
				}
				expectRectsNotToOverlap(placeBox, addBox);
			}
			// The pill stays 36px visually; its ::after layer carries the 44px hit area.
			const hitTarget = await add.evaluate((element) => {
				const after = getComputedStyle(element, '::after');
				return { width: Number.parseFloat(after.width), height: Number.parseFloat(after.height) };
			});
			expect(hitTarget.width).toBeGreaterThanOrEqual(44);
			expect(hitTarget.height).toBeGreaterThanOrEqual(44);
			// Place, less, more, list: the order of the eye.
			await place.focus();
			for (let step = 0; step < 3; step += 1) await page.keyboard.press('Tab');
			await expect(add).toBeFocused();
		} else if (route === 'chores') {
			const row = page.locator('[data-slot="item"]').filter({ hasText: 'Bad putzen' }).first();
			expect(await row.count()).toBe(1);
			const title = row.locator('[data-slot="item-title"]');
			const actions = row.locator('[data-slot="item-actions"]');
			const rowBox = await row.boundingBox();
			const titleBox = await title.boundingBox();
			const actionsBox = await actions.boundingBox();
			expect(rowBox).not.toBeNull();
			expect(titleBox).not.toBeNull();
			expect(actionsBox).not.toBeNull();
			await assertWholeWordsOnSingleLines(title, ['Bad', 'putzen']);
			if (rowBox && titleBox && actionsBox) {
				expect(titleBox.x).toBeGreaterThanOrEqual(rowBox.x);
				expect(titleBox.x + titleBox.width).toBeLessThanOrEqual(rowBox.x + rowBox.width);
				expect(actionsBox.x).toBeGreaterThanOrEqual(rowBox.x);
				expect(actionsBox.x + actionsBox.width).toBeLessThanOrEqual(rowBox.x + rowBox.width);
				expectRectsNotToOverlap(titleBox, actionsBox);
			}
			for (const button of await row.getByRole('button').all()) {
				const box = await button.boundingBox();
				expect(box).not.toBeNull();
				if (!box) continue;
				// Buttons stay 36px visually; the ::after layer carries the 44px hit area.
				const hitHeight = await button.evaluate(
					(el) => Number.parseFloat(getComputedStyle(el, '::after').height) || 0,
				);
				expect(Math.max(box.height, hitHeight)).toBeGreaterThanOrEqual(44);
				expect(box.x + box.width).toBeLessThanOrEqual(viewportWidth + 1);
			}
		} else {
			// Today's own chore stands on the stage: whole words, inside the screen.
			const today = page.getByRole('region', { name: 'Für dich' });
			for (const value of ['Heute bist du dran', 'Bad putzen']) {
				const text = today.getByText(value, { exact: true });
				await expect(text).toHaveCount(1);
				const metrics = await text.evaluate((element) => {
					const textNode = [...element.childNodes].find((node) => node.nodeType === Node.TEXT_NODE);
					if (!textNode) throw new Error('Home stage text node missing');
					const content = textNode.textContent ?? '';
					let start = 0;
					const words = content.split(' ').map((word) => {
						const range = document.createRange();
						range.setStart(textNode, content.indexOf(word, start));
						start = content.indexOf(word, start) + word.length;
						range.setEnd(textNode, start);
						const rect = range.getBoundingClientRect();
						return {
							word,
							lineCount: range.getClientRects().length,
							left: rect.left,
							right: rect.right,
						};
					});
					return words;
				});
				for (const word of metrics) {
					expect(word.lineCount, word.word).toBe(1);
					expect(word.left, word.word).toBeGreaterThanOrEqual(0);
					expect(word.right, word.word).toBeLessThanOrEqual(viewportWidth + 1);
				}
			}
			const done = today.getByRole('button', { name: /Als erledigt markieren: Bad putzen/ });
			const box = await done.boundingBox();
			expect(box).not.toBeNull();
			if (box) {
				expect(box.height).toBeGreaterThanOrEqual(44);
				expect(box.x + box.width).toBeLessThanOrEqual(viewportWidth + 1);
			}
		}

		// So few bought items stand open below the list, with the admin's way to remove them all.
		if (route === 'shopping') {
			await expect(page.getByRole('button', { name: /^Alle entfernen/ })).toBeVisible();
		}
		const lastAction =
			route === 'shopping'
				? page.locator('[data-shopping-row]').last()
				: route === 'supplies'
					? page.locator('[data-inventory-item]').last()
					: route === 'chores'
						? page.getByRole('button', { name: /Als erledigt markieren: Bad putzen/ })
						: page.locator('main a').last();
		await expect(lastAction).toHaveCount(1);
		// Expanded sections and smooth scroll need a moment until the layout settles.
		await expect(async () => {
			await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
			const lastActionBox = await lastAction.boundingBox();
			const finalNavBox = await nav.boundingBox();
			expect(lastActionBox).not.toBeNull();
			expect(finalNavBox).not.toBeNull();
			if (lastActionBox && finalNavBox) {
				expect(lastActionBox.y + lastActionBox.height).toBeLessThanOrEqual(finalNavBox.y - 4);
			}
		}).toPass({ timeout: 5000 });
	}

	for (const route of ['home', 'chores', 'shopping', 'supplies'] as const) {
		for (const colorScheme of ['light'] as const) {
			for (const textScale of ['normal', '200%'] as const) {
				test(`${route} remains readable at 320px (${colorScheme}, ${textScale} text)`, async ({
					page,
					browserName,
				}) => {
					await page.setViewportSize({ width: 320, height: 740 });
					await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
					await setupMember(page);
					if (route === 'shopping') {
						// Keep the admin-only clear action present for the layout measurement;
						// non-admin visibility is covered by the focused authorization test.
						await page.route(`**/api/wg/${SHARE_CODE}/members*`, (request) =>
							request.fulfill({
								json: {
									members: [{ id: MEMBER_ID, name: 'Jonas', active: true }],
									viewerIsAdmin: true,
								},
							}),
						);
					}
					await mockLayoutApis(page);
					await navigateToFeature(
						page,
						route === 'home' ? `/wg/${SHARE_CODE}` : `/wg/${SHARE_CODE}/${route}`,
					);
					await dismissOnboarding(page);
					await expect(
						page.getByRole('heading', {
							name:
								route === 'home'
									? 'Für dich'
									: route === 'chores'
										? 'Putzplan'
										: route === 'shopping'
											? 'Einkäufe'
											: 'Vorräte',
						}),
					).toBeVisible({ timeout: 30_000 });
					// WebKit reports no touch points even with touch emulation on.
					if (browserName !== 'webkit') {
						expect(await page.evaluate(() => navigator.maxTouchPoints)).toBeGreaterThan(0);
					}
					if (textScale === '200%') {
						await page.evaluate(() => {
							document.documentElement.style.fontSize = '200%';
						});
						await page.setViewportSize({ width: 320, height: 740 });
						await expect.poll(() => page.evaluate(() => window.innerWidth)).toBe(320);
					}
					// Chromium answers the first computed-style read after a device-metrics
					// override with the previous value; poll until the style has settled.
					const readRootFontSize = () =>
						page.evaluate(() => getComputedStyle(document.documentElement).fontSize);
					if (textScale === '200%') await expect.poll(readRootFontSize).toBe('32px');
					const rootFontSize = await readRootFontSize();
					// Normal text scales fluidly on narrow phones (90-100%); 200% stays exact.
					if (textScale === '200%') {
						expect(rootFontSize).toBe('32px');
					} else {
						expect(Number.parseFloat(rootFontSize)).toBeGreaterThanOrEqual(14.4);
						expect(Number.parseFloat(rootFontSize)).toBeLessThanOrEqual(16);
					}
					if (route === 'supplies') {
						await page
							.getByRole('button', { name: 'Vorrat hinzufügen', exact: true })
							.first()
							.click();
						await assertInventoryModal(page, page.viewportSize()?.width ?? 320);
						await page.screenshot({
							path: test
								.info()
								.outputPath(`inventory-modal-${colorScheme}-${textScale.replace('%', '')}.png`),
							fullPage: true,
						});
						// The fields scroll, the save button below them stays.
						const fields = page.locator('[data-slot="drawer-content"] form > div').first();
						await fields.evaluate((element) => element.scrollTo(0, element.scrollHeight));
						await expect
							.poll(() =>
								fields.evaluate(
									({ scrollTop, clientHeight, scrollHeight }) =>
										Math.ceil(scrollTop + clientHeight) >= scrollHeight,
								),
							)
							.toBe(true);
						await page.screenshot({
							path: test
								.info()
								.outputPath(
									`inventory-modal-bottom-${colorScheme}-${textScale.replace('%', '')}.png`,
								),
							fullPage: true,
						});
						await page
							.getByRole('button', { name: 'Schließen', exact: true })
							.click({ force: true });
						await expect(page.getByRole('heading', { name: 'Neuer Vorrat' })).toBeHidden();
						await expect(page.locator('[data-slot="drawer-content"]')).toHaveCount(0);
						await page.evaluate(() =>
							Promise.all(
								document
									.getAnimations()
									// Those driven by scrolling never finish.
									.filter((animation) => animation.timeline instanceof DocumentTimeline)
									.map((animation) => animation.finished.catch(() => undefined)),
							),
						);
					}
					await assertViewportLayout(page, route);
					await page.screenshot({
						path: test
							.info()
							.outputPath(`${route}-${colorScheme}-${textScale.replace('%', '')}.png`),
						fullPage: true,
					});
				});
			}
		}
	}

	// Minimal matrix next to the 320px light case above: 320px dark at 200% text.
	const extraInventoryLayouts = [{ width: 320, colorScheme: 'dark', textScale: '200%' }] as const;

	for (const { width, colorScheme, textScale } of extraInventoryLayouts) {
		test(`inventory row remains readable at ${width}px (${colorScheme}, ${textScale} text)`, async ({
			page,
		}) => {
			await page.setViewportSize({ width, height: 740 });
			await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
			await setupMember(page);
			await mockLayoutApis(page);
			await navigateToFeature(page, `/wg/${SHARE_CODE}/supplies`);
			await dismissOnboarding(page);
			await expect(page.getByRole('heading', { name: 'Vorräte' })).toBeVisible({ timeout: 30_000 });
			if (textScale === '200%') {
				await page.evaluate(() => {
					document.documentElement.style.fontSize = '200%';
				});
				await page.setViewportSize({ width, height: 740 });
				await expect.poll(() => page.evaluate(() => window.innerWidth)).toBe(width);
			}
			// Chromium answers the first computed-style read after a device-metrics
			// override with the previous value; poll until the style has settled.
			const readRootFontSize = () =>
				page.evaluate(() => getComputedStyle(document.documentElement).fontSize);
			if (textScale === '200%') await expect.poll(readRootFontSize).toBe('32px');
			const rootFontSize = await readRootFontSize();
			if (textScale === '200%') {
				expect(rootFontSize).toBe('32px');
			} else {
				expect(Number.parseFloat(rootFontSize)).toBeGreaterThanOrEqual(14.4);
				expect(Number.parseFloat(rootFontSize)).toBeLessThanOrEqual(16);
			}
			await assertViewportLayout(page, 'supplies');
			await page.screenshot({
				path: test
					.info()
					.outputPath(`inventory-row-${width}-${colorScheme}-${textScale.replace('%', '')}.png`),
				fullPage: true,
			});
		});
	}
});
