// CSV import wizard in the browser: responsive layout and error notices.
// Why: the wizard actions must stay reachable at narrow widths and large text, and back navigation must not keep stale errors.

import { expect, type Locator, type Page, test } from '@playwright/test';
import {
	dismissOnboarding,
	FIXTURE_WG,
	inMinimalMatrix,
	navigateToFeature,
	setupMember,
	skipUnlessFixtures,
} from './support/helpers';

test.describe('import wizard responsive', () => {
	skipUnlessFixtures();

	test('vertical source choices follow Up and Down keys and select with Enter', async ({
		page,
	}) => {
		await setupMember(page);
		await navigateToFeature(page, `/wg/${FIXTURE_WG.shareCode}/import`);
		await dismissOnboarding(page);

		const splitwise = page.getByRole('button', { name: 'Splitwise CSV' });
		const splid = page.getByRole('button', { name: 'Splid CSV' });
		await splitwise.focus();
		await page.keyboard.press('ArrowDown');
		await expect(splid).toBeFocused();
		await page.keyboard.press('ArrowUp');
		await expect(splitwise).toBeFocused();
		await page.keyboard.press('ArrowDown');
		await page.keyboard.press('Enter');
		await expect(page.getByRole('heading', { name: 'Woher kommen die Ausgaben?' })).toBeHidden();
		await expect(page.getByLabel('CSV-Datei auswählen')).toBeAttached();
	});

	test('the source picker offers Tricount and Settle Up next to the other sources', async ({
		page,
	}) => {
		await setupMember(page);
		await navigateToFeature(page, `/wg/${FIXTURE_WG.shareCode}/import`);
		await dismissOnboarding(page);

		for (const name of [
			'Splitwise CSV',
			'Splid CSV',
			'Tricount Tabelle als CSV speichern',
			'Settle Up CSV',
			'Screenshot',
		]) {
			await expect(page.getByRole('button', { name })).toBeVisible();
		}
		await page.getByRole('button', { name: 'Settle Up CSV' }).click();
		await expect(page.getByLabel('CSV-Datei auswählen')).toBeAttached();
	});

	async function setLargeText(page: Page): Promise<void> {
		await page.evaluate(() => {
			const nonce = document.querySelector<HTMLScriptElement>('script[nonce]')?.nonce;
			if (!nonce) throw new Error('CSP nonce not found');
			const style = document.createElement('style');
			style.nonce = nonce;
			style.textContent = 'html { font-size: 200% !important; }';
			document.head.append(style);
		});
	}

	async function expectPageFits(page: Page, width: number): Promise<void> {
		const dimensions = await page.evaluate(() => ({
			documentWidth: document.documentElement.scrollWidth,
			clientWidth: document.documentElement.clientWidth,
			bodyWidth: document.body.scrollWidth,
		}));
		expect(dimensions.documentWidth).toBeLessThanOrEqual(width);
		expect(dimensions.documentWidth).toBeLessThanOrEqual(dimensions.clientWidth);
		expect(dimensions.bodyWidth).toBeLessThanOrEqual(width);
	}

	async function expectElementReachable(
		page: Page,
		element: Locator,
		viewportWidth: number,
	): Promise<void> {
		await expect(element).toBeVisible();
		// Center the element: Playwright treats an element behind the fixed navigation as already visible.
		await element.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
		const bounds = await element.boundingBox();
		if (!bounds) throw new Error('Action has no visible bounds');
		const viewport = page.viewportSize();
		if (!viewport) throw new Error('Viewport size is unavailable');
		const navBounds = await page
			.getByRole('navigation', { name: 'WG Hauptnavigation' })
			.boundingBox();
		if (!navBounds) throw new Error('WG navigation has no visible bounds');
		expect(bounds.x).toBeGreaterThanOrEqual(0);
		expect(bounds.x + bounds.width).toBeLessThanOrEqual(viewportWidth);
		expect(bounds.y).toBeGreaterThanOrEqual(0);
		expect(bounds.y + bounds.height).toBeLessThanOrEqual(viewport.height);
		expect(bounds.y + bounds.height).toBeLessThanOrEqual(navBounds.y);
	}

	async function expectActionBounds(
		page: Page,
		labels: string[],
		viewportWidth: number,
	): Promise<void> {
		for (const label of labels) {
			const action = page.getByRole('button', { name: label, exact: true });
			await expectElementReachable(page, action, viewportWidth);
		}
		await expectPageFits(page, viewportWidth);
	}

	const parsedExpense = {
		date: '2026-09-25T00:00:00.000Z',
		description: 'Wocheneinkauf',
		amountCents: 1200,
		currency: 'EUR',
		paidByName: FIXTURE_WG.memberName,
		splits: [{ memberName: FIXTURE_WG.memberName, amountCents: 1200 }],
		warnings: [],
	};

	for (const width of [320, 360] as const) {
		for (const largeText of [false, true] as const) {
			const textScale = largeText ? '32px' : 'normal';
			for (const colorScheme of ['light', 'dark'] as const) {
				if (!inMinimalMatrix({ width, dark: colorScheme === 'dark', large: largeText })) continue;
				test(`Splitwise import actions fit at ${width}px with ${textScale} root text (${colorScheme})`, async ({
					page,
				}) => {
					await page.setViewportSize({ width, height: 844 });
					await page.emulateMedia({ colorScheme });
					await setupMember(page);
					await page.route(`**/api/wg/${FIXTURE_WG.shareCode}/imports/preview`, (route) =>
						route.fulfill({
							json: {
								parsed: [parsedExpense],
								payloadHash: 'responsive-import-payload',
								memberMapping: { [FIXTURE_WG.memberName]: FIXTURE_WG.memberId },
								conflicts: [],
								members: [{ id: FIXTURE_WG.memberId, name: FIXTURE_WG.memberName }],
							},
						}),
					);
					await page.route(`**/api/wg/${FIXTURE_WG.shareCode}/imports/commit`, (route) =>
						route.fulfill({
							json: {
								importId: 'responsive-import',
								inserted: 1,
								skipped: 0,
								errors: [],
								warning: null,
							},
						}),
					);

					await navigateToFeature(page, `/wg/${FIXTURE_WG.shareCode}/import`);
					await dismissOnboarding(page);
					if (largeText) await setLargeText(page);
					await expect(page.getByRole('button', { name: /Splitwise CSV/ })).toBeVisible();
					await expect
						.poll(() =>
							page.locator('html').evaluate((element) => element.classList.contains('dark')),
						)
						.toBe(colorScheme === 'dark');

					const isDark = await page
						.locator('html')
						.evaluate((element) => element.classList.contains('dark'));
					expect(isDark).toBe(colorScheme === 'dark');
					const rootFontSize = await page.evaluate(() =>
						Number.parseFloat(getComputedStyle(document.documentElement).fontSize),
					);
					if (largeText) expect(rootFontSize).toBe(32);
					else expect(rootFontSize).toBeGreaterThanOrEqual(14);

					await page.getByRole('button', { name: /Splitwise CSV/ }).click();
					await expect(page.getByRole('heading', { name: 'Datei aus Splitwise' })).toBeVisible();
					// Without a file there is nothing to continue with: choosing one is the only main action.
					await expect(page.getByRole('button', { name: 'Weiter', exact: true })).toHaveCount(0);
					await expectElementReachable(
						page,
						page.getByText('Datei auswählen', { exact: true }),
						width,
					);
					await expectActionBounds(page, ['Zurück'], width);

					if (width === 320 && largeText && colorScheme === 'light') {
						const back = page.getByRole('button', { name: 'Zurück', exact: true });
						// The way back stands before the question in the page's order.
						await page.getByRole('heading', { name: 'Datei aus Splitwise' }).focus();
						for (
							let attempt = 0;
							attempt < 8 && !(await back.evaluate((el) => el === document.activeElement));
							attempt += 1
						) {
							await page.keyboard.press('Shift+Tab');
						}
						expect(await back.evaluate((el) => el === document.activeElement)).toBe(true);
						await page.keyboard.press('Enter');
						await expect(
							page.getByRole('heading', { name: 'Woher kommen die Ausgaben?' }),
						).toBeVisible();
						await navigateToFeature(page, `/wg/${FIXTURE_WG.shareCode}/import`);
						await setLargeText(page);
						const restartedFontSize = await page.evaluate(() =>
							Number.parseFloat(getComputedStyle(document.documentElement).fontSize),
						);
						expect(restartedFontSize).toBe(32);
						await page.getByRole('button', { name: /Splitwise CSV/ }).click();
					}

					await page.getByText('Oder Inhalt einfügen', { exact: true }).click();
					await page.getByRole('textbox', { name: 'Inhalt des Exports' }).fill('fixture export');
					await page.getByRole('button', { name: 'Weiter', exact: true }).click();
					await expect(page.getByRole('heading', { name: 'Wer ist wer?' })).toBeVisible();
					await expectActionBounds(page, ['Weiter', 'Zurück'], width);

					await page.getByRole('button', { name: 'Weiter', exact: true }).click();
					await expect(page.getByRole('heading', { name: 'Stimmt alles?' })).toBeVisible();
					await expectActionBounds(page, ['1 Ausgabe importieren', 'Zurück'], width);

					await page.getByRole('button', { name: '1 Ausgabe importieren', exact: true }).click();
					await expect(page.getByRole('heading', { name: '1 Ausgabe importiert' })).toBeVisible();
					await expect(page.getByRole('heading', { name: '1 Ausgabe importiert' })).toBeFocused();
					const expensesLink = page.getByRole('link', { name: 'Zu den Ausgaben', exact: true });
					await expectElementReachable(page, expensesLink, width);
					await expectPageFits(page, width);
				});
			}
		}
	}
});

test.describe('import default selection', () => {
	skipUnlessFixtures();

	test('the unticked receipt lines stay unticked when the same input is read again', async ({
		page,
	}) => {
		const row = {
			date: '2026-09-25T00:00:00.000Z',
			currency: 'EUR',
			paidByName: FIXTURE_WG.memberName,
			warnings: [],
		};
		await setupMember(page);
		await page.route(`**/api/wg/${FIXTURE_WG.shareCode}/imports/preview`, (route) =>
			route.fulfill({
				json: {
					parsed: [
						{
							...row,
							description: 'Milch',
							amountCents: 119,
							splits: [{ memberName: FIXTURE_WG.memberName, amountCents: 119 }],
							unselected: true,
						},
						{
							...row,
							description: 'REWE',
							amountCents: 368,
							splits: [{ memberName: FIXTURE_WG.memberName, amountCents: 368 }],
						},
					],
					payloadHash: 'receipt-selection-payload',
					memberMapping: { [FIXTURE_WG.memberName]: FIXTURE_WG.memberId },
					conflicts: [],
					members: [{ id: FIXTURE_WG.memberId, name: FIXTURE_WG.memberName }],
				},
			}),
		);
		await navigateToFeature(page, `/wg/${FIXTURE_WG.shareCode}/import`);
		await dismissOnboarding(page);
		await page.getByRole('button', { name: /Splitwise CSV/ }).click();
		await page.getByText('Oder Inhalt einfügen', { exact: true }).click();
		const field = page.getByRole('textbox', { name: 'Inhalt des Exports' });
		const next = page.getByRole('button', { name: 'Weiter', exact: true });
		const onlyTheTotal = page.getByRole('button', { name: '1 Ausgabe importieren', exact: true });

		await field.fill('receipt text');
		await next.click();
		await next.click();
		await expect(onlyTheTotal).toBeVisible();

		await page.getByRole('button', { name: 'Zurück', exact: true }).click();
		await page.getByRole('button', { name: 'Zurück', exact: true }).click();
		// Editing and reverting discards the preview; the payload ends up unchanged.
		if (!(await field.isVisible()))
			await page.getByText('Oder Inhalt einfügen', { exact: true }).click();
		await field.fill('receipt text edited');
		await field.fill('receipt text');
		await next.click();
		await next.click();
		await expect(onlyTheTotal).toBeVisible();
	});
});

test.describe('import undo', () => {
	skipUnlessFixtures();

	test('the result step takes the whole import back after a confirmation', async ({ page }) => {
		await page.setViewportSize({ width: 360, height: 844 });
		await setupMember(page);
		await page.route(`**/api/wg/${FIXTURE_WG.shareCode}/imports/preview`, (route) =>
			route.fulfill({
				json: {
					parsed: [
						{
							date: '2026-09-25T00:00:00.000Z',
							description: 'Wocheneinkauf',
							amountCents: 1200,
							currency: 'EUR',
							paidByName: FIXTURE_WG.memberName,
							splits: [{ memberName: FIXTURE_WG.memberName, amountCents: 1200 }],
							warnings: [],
						},
					],
					payloadHash: 'undo-import-payload',
					memberMapping: { [FIXTURE_WG.memberName]: FIXTURE_WG.memberId },
					conflicts: [],
					members: [{ id: FIXTURE_WG.memberId, name: FIXTURE_WG.memberName }],
				},
			}),
		);
		await page.route(`**/api/wg/${FIXTURE_WG.shareCode}/imports/commit`, (route) =>
			route.fulfill({
				json: { importId: 'undo-import', inserted: 1, skipped: 0, errors: [], warning: null },
			}),
		);
		const undoRequests: string[] = [];
		await page.route(`**/api/wg/${FIXTURE_WG.shareCode}/imports/undo-import`, (route) => {
			undoRequests.push(route.request().method());
			return route.fulfill({ json: { removed: 1 } });
		});

		await navigateToFeature(page, `/wg/${FIXTURE_WG.shareCode}/import`);
		await dismissOnboarding(page);
		await page.getByRole('button', { name: /Splitwise CSV/ }).click();
		await page.getByText('Oder Inhalt einfügen', { exact: true }).click();
		await page.getByRole('textbox', { name: 'Inhalt des Exports' }).fill('fixture export');
		await page.getByRole('button', { name: 'Weiter', exact: true }).click();
		await page.getByRole('button', { name: 'Weiter', exact: true }).click();
		await expect(page.getByRole('list', { name: 'Import-Vorschau' })).toContainText('Lebensmittel');
		await page.getByRole('button', { name: '1 Ausgabe importieren', exact: true }).click();
		await expect(page.getByRole('heading', { name: '1 Ausgabe importiert' })).toBeVisible();

		await page.getByRole('button', { name: 'Import rückgängig machen' }).click();
		expect(undoRequests).toEqual([]);
		const confirmation = page.getByRole('alertdialog', { name: 'Import rückgängig machen?' });
		await confirmation.getByRole('button', { name: 'Entfernen' }).click();
		await expect(page.getByRole('heading', { name: 'Import rückgängig gemacht' })).toBeFocused();
		await expect(page.getByText('1 Ausgabe wurde entfernt')).toBeVisible();
		expect(undoRequests).toEqual(['DELETE']);
		await page.getByRole('button', { name: 'Neu importieren' }).click();
		await expect(page.getByRole('heading', { name: 'Woher kommen die Ausgaben?' })).toBeVisible();
	});
});

test.describe('import error notice', () => {
	skipUnlessFixtures();
	test.use({ hasTouch: true, isMobile: true });

	test('browser back moves one wizard step back and asks before leaving with input', async ({
		page,
		browserName,
	}) => {
		test.skip(
			browserName !== 'chromium',
			'Throttles the CPU through a CDP session, which only Chromium offers.',
		);
		const preview = {
			parsed: [
				{
					date: '2026-01-01',
					description: 'Testeintrag',
					amountCents: 1000,
					currency: 'EUR',
					paidByName: FIXTURE_WG.memberName,
					splits: [{ memberName: FIXTURE_WG.memberName, amountCents: 1000 }],
					warnings: [],
				},
			],
			payloadHash: 'hash-back',
			memberMapping: { [FIXTURE_WG.memberName]: FIXTURE_WG.memberId },
			conflicts: [],
			members: [{ id: FIXTURE_WG.memberId, name: FIXTURE_WG.memberName }],
		};
		await setupMember(page);
		await page.route(`**/api/wg/${FIXTURE_WG.shareCode}/imports/preview`, (route) =>
			route.fulfill({ json: preview }),
		);
		await navigateToFeature(page, `/wg/${FIXTURE_WG.shareCode}/import`);
		await dismissOnboarding(page);

		const source = page.getByRole('button', { name: 'Splitwise CSV' });
		await source.click();
		await page.getByText('Oder Inhalt einfügen').click();
		await page.getByLabel('Inhalt des Exports').fill('irrelevant, response is mocked');
		await page.getByRole('button', { name: 'Weiter', exact: true }).click();
		await expect(page.getByRole('heading', { name: 'Wer ist wer?' })).toBeVisible();

		await page.goBack();
		await expect(page.getByLabel('Inhalt des Exports')).toHaveValue(
			'irrelevant, response is mocked',
		);
		await page.goBack();
		await expect(page.getByRole('heading', { name: 'Woher kommen die Ausgaben?' })).toBeVisible();
		// Tapping the chosen source again moves on and keeps the input.
		await expect(source).toHaveAttribute('aria-pressed', 'true');
		await source.click();
		await expect(page.getByLabel('Inhalt des Exports')).toHaveValue(
			'irrelevant, response is mocked',
		);

		await page.goBack();
		// The guard re-pushes its entry in the popstate handler; wait for it before the next back.
		await expect(page.getByRole('heading', { name: 'Woher kommen die Ausgaben?' })).toBeVisible();
		await page.goBack();
		await expect(page.getByRole('alertdialog')).toContainText('Import-Eingaben verwerfen?');
		// A slow device commits the navigation after the overlay markers are cleaned
		// up; throttling the CPU reproduces that order.
		const cdp = await page.context().newCDPSession(page);
		await cdp.send('Emulation.setCPUThrottlingRate', { rate: 20 });
		await page.getByRole('button', { name: 'Verwerfen' }).click();
		// At 20x even a plain link to Expenses takes ~5.5 s; a stuck navigation never arrives.
		await expect(page).toHaveURL(new RegExp(`/wg/${FIXTURE_WG.shareCode}/expenses`), {
			timeout: 30_000,
		});
		// The wizard's marker entries are gone: back does not land on the empty wizard.
		await page.goBack();
		await expect(page).not.toHaveURL(/\/import/);
	});

	test('going back from the preview step clears a stale commit error', async ({ page }) => {
		const preview = {
			parsed: [
				{
					date: '2026-01-01',
					description: 'Testeintrag',
					amountCents: 1000,
					currency: 'EUR',
					paidByName: FIXTURE_WG.memberName,
					splits: [{ memberName: FIXTURE_WG.memberName, amountCents: 1000 }],
					warnings: [],
				},
			],
			payloadHash: 'hash-1',
			memberMapping: { [FIXTURE_WG.memberName]: FIXTURE_WG.memberId },
			conflicts: [],
			members: [{ id: FIXTURE_WG.memberId, name: FIXTURE_WG.memberName }],
		};

		await setupMember(page);
		await page.route(`**/api/wg/${FIXTURE_WG.shareCode}/imports/preview`, (route) =>
			route.fulfill({ json: preview }),
		);
		await page.route(`**/api/wg/${FIXTURE_WG.shareCode}/imports/commit`, (route) =>
			route.fulfill({ status: 500, json: { error: 'server_error' } }),
		);

		await navigateToFeature(page, `/wg/${FIXTURE_WG.shareCode}/import`);
		await dismissOnboarding(page);

		await page.getByRole('button', { name: 'Splitwise CSV' }).click();
		await page.getByText('Oder Inhalt einfügen').click();
		await page.getByLabel('Inhalt des Exports').fill('irrelevant, response is mocked');
		await page.getByRole('button', { name: 'Weiter', exact: true }).click();

		await page.getByRole('button', { name: 'Weiter', exact: true }).click();

		await page.getByRole('button', { name: '1 Ausgabe importieren' }).click();
		await expect(page.getByText('Import fehlgeschlagen', { exact: false })).toBeVisible();

		await page.getByRole('button', { name: 'Zurück' }).click();
		await expect(page.getByRole('heading', { name: 'Wer ist wer?' })).toBeVisible();
		await expect(page.getByText('Import fehlgeschlagen', { exact: false })).toHaveCount(0);
	});
});
