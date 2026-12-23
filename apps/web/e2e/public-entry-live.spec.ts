// Hosted public entry (Supabase) live lane; CI references this file by name.
// Why: only hosted evidence that public exploration, create/join choices and private deep-link protection work against real Supabase.

import { expect, test } from '@playwright/test';

test.describe('live public dashboard entry', () => {
	test.skip(
		process.env.PUBLIC_ENTRY_E2E !== 'true',
		'Requires an explicitly selected public deployment.',
	);
	test.describe.configure({ retries: 0 });

	test('visitors can explore before choosing to create a WG', async ({ page }) => {
		await page.goto('/');
		await expect(page).toHaveURL(new URL('/', process.env.BASE_URL).href);
		await expect(
			page.getByRole('heading', { name: 'Putzplan, Einkauf und Geld für eure WG', level: 1 }),
		).toBeVisible();
		await expect(
			page.getByRole('link', { name: 'Konto erstellen', exact: true }).first(),
		).toBeVisible();
		await expect(page.getByRole('link', { name: 'WG erstellen', exact: true })).toHaveCount(0);
		const areas = page.getByRole('region', { name: 'Das ist drin' });
		await expect(areas).toBeVisible();
		for (const [label, slug] of [
			['Putzplan', 'chores'],
			['Einkauf', 'shopping'],
			['Ausgaben', 'expenses'],
			['Pinnwand', 'pinboard'],
		] as const) {
			await expect(areas.getByRole('link', { name: new RegExp(`^${label}`) })).toHaveAttribute(
				'href',
				`/discover/${slug}`,
			);
		}
		await areas.getByRole('link', { name: /^Einkauf/ }).click();
		await expect(
			page.getByRole('heading', { name: 'Einkauf', exact: true, level: 1 }),
		).toBeVisible();
		await expect(page.getByRole('article', { name: 'Einkauf, Beispiel-WG' })).toBeVisible();
		await page
			.getByRole('navigation', { name: 'Öffentliche Hauptnavigation' })
			.getByRole('link', { name: 'Geld', exact: true })
			.click();
		await expect(
			page.getByRole('heading', { name: 'Ausgaben', exact: true, level: 1 }),
		).toBeVisible();
		await expect(page.getByRole('article', { name: 'Ausgaben, Beispiel-WG' })).toBeVisible();
		await expect(page.getByText('Pizzaabend', { exact: true })).toBeVisible();
		await page.reload();
		await expect(
			page.getByRole('heading', { name: 'Ausgaben', exact: true, level: 1 }),
		).toBeVisible();
	});

	test('creation is explicit and exposes credential choices without creating a WG', async ({
		page,
	}) => {
		await page.goto('/');
		// Account first: the guest start page offers registration; sign-in sits in the header.
		await expect(
			page.getByRole('link', { name: 'Konto erstellen', exact: true }).first(),
		).toHaveAttribute('href', '/signup');
		await page.getByRole('link', { name: 'Anmelden', exact: true }).click();
		await expect(page).toHaveURL(/\/login$/);
		await expect(page.getByLabel('E-Mail-Adresse')).toBeVisible();
		await page.getByRole('button', { name: 'Mit Passwort anmelden', exact: true }).click();
		await expect(page.getByRole('textbox', { name: 'Passwort', exact: true })).toBeVisible();
		await expect(
			page.getByRole('button', { name: 'Mit Google anmelden', exact: true }),
		).toBeVisible();
		await expect(page.getByRole('button', { name: 'WG erstellen', exact: true })).toHaveCount(0);

		// Registration has its own page: name and address only, no password, no request before both are valid.
		await page.getByRole('link', { name: 'Konto erstellen', exact: true }).click();
		await expect(page).toHaveURL(/\/signup$/);
		let codeRequests = 0;
		await page.route('**/api/auth/code-request', async (route) => {
			codeRequests += 1;
			await route.abort();
		});
		await expect(page.getByLabel('Passwort')).toHaveCount(0);
		await page.getByLabel('E-Mail-Adresse').fill('kurz@example.invalid');
		await page.getByRole('button', { name: 'Weiter', exact: true }).click();
		await expect(page.getByRole('alert').filter({ hasText: 'Namen' })).toBeVisible();
		expect(codeRequests).toBe(0);
	});

	test('an invitation survives public navigation and enters join only after selection', async ({
		page,
	}) => {
		const token = 'aB3_-xYz09aB3_-xYz09kQ';
		await page.goto(`/?invite=${token}`);
		await expect(
			page.getByRole('link', { name: 'Einladung annehmen', exact: true }).first(),
		).toHaveAttribute('href', `/invite/${token}`);
		await page
			.getByRole('region', { name: 'Das ist drin' })
			.getByRole('link', { name: /^Putzplan/ })
			.click();
		await expect(page).toHaveURL(`/discover/chores?invite=${token}`);
		await expect(
			page
				.getByRole('navigation', { name: 'Öffentliche Hauptnavigation' })
				.getByRole('link', { name: 'Start', exact: true }),
		).toHaveAttribute('href', `/?invite=${token}`);
		await page.reload();
		await page.getByRole('link', { name: 'Einladung annehmen', exact: true }).first().click();
		await expect(page).toHaveURL(`/invite/${token}`);
		// A made-up token has no invitation behind it, so a guest sees that right away.
		await expect(
			page.getByRole('heading', { name: 'Einladung nicht gültig', level: 1 }),
		).toBeVisible();
	});

	test('membership lookup failures stay visible and can be retried', async ({ page }) => {
		// Only a browser marked as signed in asks for its WGs; the middleware clears the mark
		// without a session, so set it again before the page scripts run.
		await page.addInitScript(() => {
			// biome-ignore lint/suspicious/noDocumentCookie: the page scripts read a plain cookie, so the fixture sets one
			document.cookie = 'manawg_signed_in=1; path=/';
		});
		// The language sync runs at the same time; its answer would clear the mark too early.
		await page.route('**/api/account', (route) =>
			route.fulfill({ status: 401, json: { error: 'auth_required' } }),
		);
		let attempts = 0;
		await page.route('**/api/wg/mine', async (route) => {
			attempts += 1;
			if (attempts === 1) {
				await route.fulfill({
					status: 500,
					contentType: 'application/json',
					body: JSON.stringify({ error: 'db_error' }),
				});
				return;
			}
			await route.fulfill({
				status: 401,
				contentType: 'application/json',
				body: JSON.stringify({ error: 'auth_required' }),
			});
		});
		await page.goto('/');
		await expect(page.getByText('Deine WGs konnten gerade nicht geladen werden.')).toBeVisible();
		// Background requests can pass the middleware and clear the mark again.
		await page.evaluate(() => {
			// biome-ignore lint/suspicious/noDocumentCookie: the page scripts read a plain cookie, so the fixture sets one
			document.cookie = 'manawg_signed_in=1; path=/';
		});
		await page.getByRole('button', { name: 'Erneut prüfen', exact: true }).click();
		await expect.poll(() => attempts).toBeGreaterThan(1);
		await expect(
			page.getByRole('link', { name: 'Konto erstellen', exact: true }).first(),
		).toBeVisible();
	});

	test('keeps web navigation opaque in high contrast', async ({ page }) => {
		await page.emulateMedia({ forcedColors: 'active', contrast: 'more' });
		await page.goto('/discover/chores');
		const material = page.getByRole('navigation', { name: 'Öffentliche Hauptnavigation' });
		await expect(material).toBeVisible();
		const fallback = await material.evaluate((element) => {
			const layer = element.querySelector('.glass');
			if (!(layer instanceof HTMLElement)) return null;
			const styles = getComputedStyle(layer);
			return {
				backgroundColor: styles.backgroundColor,
				backgroundImage: styles.backgroundImage,
			};
		});
		expect(fallback).not.toBeNull();
		expect(fallback?.backgroundImage).toBe('none');
		expect(fallback?.backgroundColor).not.toBe('rgba(0, 0, 0, 0)');
	});

	test('old browser history and private deep links cannot bypass account checks', async ({
		page,
	}) => {
		await page.addInitScript(() => {
			localStorage.setItem(
				'manawg_known_wgs',
				JSON.stringify([
					{ code: 'ZZZZZZZZ', name: 'Old browser history', lastVisitedAt: Date.now() },
				]),
			);
		});
		await page.goto('/');
		await expect(page.getByText('Old browser history')).toHaveCount(0);
		await page.goto('/wg/ZZZZZZZZ/expenses');
		await expect(page).toHaveURL(/\/login\?next=/);
		expect(new URL(page.url()).searchParams.get('next')).toBe('/wg/ZZZZZZZZ/expenses');
	});
});
