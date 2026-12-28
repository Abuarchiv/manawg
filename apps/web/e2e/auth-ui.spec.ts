// E-mail code login, password sign-in and registration inbox state against a fake Supabase
// project served by the second fixture server. Live Supabase auth is covered by supabase-auth-live and social-login-live.

import { expect, type Page, type Route, test } from '@playwright/test';

import { FIXTURE_WG, mockNoWgs, skipUnlessDbDown } from './support/helpers';

// These specs answer the Supabase /auth/v1 and /api/auth requests through page routes.
// They run on the second fixture server, built with a fake Supabase project
// (see playwright.config.ts).

test.describe('auth e-mail code flow', () => {
	test.describe('e-mail code authentication fixture', () => {
		skipUnlessDbDown();

		test('signs in with a mailed code and prefills the account name', async ({ page }) => {
			await page.setViewportSize({ width: 320, height: 780 });
			const user = { email: 'mina@example.invalid' };
			const verifyBodies: unknown[] = [];
			let signedIn = false;
			const json = (
				route: Route,
				status: number,
				body: unknown,
				headers: Record<string, string> = {},
			) =>
				route.fulfill({
					status,
					contentType: 'application/json',
					headers,
					body: JSON.stringify(body),
				});
			await page.route('**/api/auth/code-request', (route) => json(route, 200, { ok: true }));
			await page.route('**/api/auth/code-verify', (route) => {
				verifyBodies.push(route.request().postDataJSON());
				if (verifyBodies.length === 1) {
					return json(route, 403, { error: 'otp_expired', code: 'otp_expired' });
				}
				signedIn = true;
				// The real route sets the HttpOnly session cookies and this hint.
				return json(
					route,
					200,
					{ sessionEstablished: true },
					{ 'set-cookie': 'manawg_signed_in=1; Path=/' },
				);
			});
			await page.route('**/api/auth/identities', (route) =>
				json(route, 200, {
					email: user.email,
					hasPassword: false,
					hasGoogle: false,
					name: 'Mina Muster',
				}),
			);
			await page.route('**/api/wg/mine', (route) =>
				signedIn
					? route.fulfill({ status: 200, contentType: 'application/json', body: '{"wgs":[]}' })
					: route.fulfill({ status: 401, contentType: 'application/json', body: '{}' }),
			);

			await page.goto('/login');
			await expect(page.getByRole('region', { name: 'Mit E-Mail-Code anmelden' })).toBeVisible();
			await page.getByLabel('E-Mail-Adresse').fill('Mina@Example.invalid');
			await page.getByRole('button', { name: 'Code per E-Mail senden' }).click();

			await expect(page.getByRole('heading', { name: 'Code eingeben' })).toBeVisible();
			const code = page.getByLabel('8-stelliger Code');
			await expect(code).toBeFocused();
			await expect(code).toHaveAttribute('autocomplete', 'one-time-code');
			await expect(
				page.getByRole('button', { name: /Code erneut senden in \d+ s/ }),
			).toBeDisabled();

			await code.fill('123');
			await page.getByRole('button', { name: 'Anmelden', exact: true }).click();
			await expect(code).toHaveAttribute('aria-invalid', 'true');
			expect(verifyBodies).toHaveLength(0);

			// The last digit sends the code; a wrong one leaves an empty field for the next.
			await code.fill('12345678');
			await expect(
				page.getByText('Code falsch oder abgelaufen. Fordere einen neuen an.'),
			).toBeVisible();
			await expect(code).toHaveValue('');
			await expect(code).toBeFocused();

			// The second attempt is accepted and lands on the start page with the account name known.
			await code.fill('87654321');
			await page.getByRole('button', { name: 'Neue WG erstellen', exact: true }).click();
			expect(verifyBodies.at(-1)).toEqual({
				email: 'mina@example.invalid',
				token: '87654321',
			});
			await expect(page.getByText('Mina Muster', { exact: true })).toBeVisible();
			await page.getByRole('button', { name: 'Anzeigenamen ändern' }).click();
			await expect(page.getByLabel('Dein Anzeigename')).toHaveValue('Mina Muster');
		});
	});
});

test.describe('auth method responsive', () => {
	test.describe('password button at large text', () => {
		skipUnlessDbDown();

		for (const scheme of ['light', 'dark'] as const) {
			test(`keeps the password button label intact at 320px in ${scheme} mode`, async ({
				page,
			}) => {
				await page.setViewportSize({ width: 320, height: 780 });
				await page.emulateMedia({ colorScheme: scheme });
				await page.addInitScript((theme) => localStorage.setItem('manawg-theme', theme), scheme);
				await page.route('**/__auth-test-root32.css', (route) =>
					route.fulfill({
						status: 200,
						contentType: 'text/css',
						body: 'html { font-size: 32px !important; }',
					}),
				);

				await page.goto('/login');
				await page.evaluate(
					() =>
						new Promise<void>((resolve, reject) => {
							const stylesheet = document.createElement('link');
							stylesheet.rel = 'stylesheet';
							stylesheet.href = '/__auth-test-root32.css';
							stylesheet.onload = () => resolve();
							stylesheet.onerror = () => reject(new Error('root font fixture failed to load'));
							document.head.append(stylesheet);
						}),
				);
				await page.waitForFunction(
					({ dark }) =>
						getComputedStyle(document.documentElement).fontSize === '32px' &&
						document.documentElement.classList.contains('dark') === dark,
					{ dark: scheme === 'dark' },
				);

				const passwordButton = page.getByRole('button', {
					name: 'Mit Passwort anmelden',
					exact: true,
				});
				await expect(passwordButton).toBeVisible();
				const geometry = await passwordButton.evaluate((button) => {
					const rect = button.getBoundingClientRect();
					const walker = document.createTreeWalker(button, NodeFilter.SHOW_TEXT);
					let wordRects: Array<{ right: number }> = [];
					while (walker.nextNode()) {
						const text = walker.currentNode.nodeValue ?? '';
						const start = text.indexOf('Passwort');
						if (start < 0) continue;
						const range = document.createRange();
						range.setStart(walker.currentNode, start);
						range.setEnd(walker.currentNode, start + 'Passwort'.length);
						wordRects = Array.from(range.getClientRects(), (line) => ({ right: line.right }));
						break;
					}
					return {
						rootFontSize: getComputedStyle(document.documentElement).fontSize,
						documentWidth: document.documentElement.scrollWidth,
						buttonRight: rect.right,
						wordRects,
					};
				});

				expect(geometry.rootFontSize).toBe('32px');
				expect(geometry.documentWidth).toBe(320);
				expect(geometry.wordRects).toHaveLength(1);
				expect(geometry.wordRects[0]?.right).toBeLessThanOrEqual(geometry.buttonRight);
			});
		}
	});
});

test.describe('auth registration code', () => {
	skipUnlessDbDown();

	test('registration mails a code, keeps the name and reports a wrong code on the same page', async ({
		page,
	}) => {
		let requestBody: unknown;
		await page.route('**/api/auth/code-request', async (route) => {
			requestBody = route.request().postDataJSON();
			await route.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' });
		});
		await page.route('**/api/auth/code-verify', (route) =>
			route.fulfill({
				status: 403,
				contentType: 'application/json',
				body: JSON.stringify({ error: 'otp_expired', code: 'otp_expired' }),
			}),
		);
		await page.goto('/signup');
		await page.getByLabel('Dein Name').fill('Mina');
		await page.getByLabel('E-Mail-Adresse').fill('Neu@Example.invalid');
		await page.getByRole('button', { name: 'Weiter', exact: true }).click();

		const code = page.getByLabel('8-stelliger Code');
		await expect(code).toBeVisible();
		await expect(code).toBeFocused();
		expect(requestBody).toEqual({ email: 'neu@example.invalid', name: 'Mina' });
		await expect(
			page.getByRole('status').filter({ hasText: 'Geschickt an neu@example.invalid.' }),
		).toBeVisible();
		await expect(page.getByRole('button', { name: /Code erneut senden in \d+ s/ })).toBeDisabled();

		await expect(page.getByRole('button', { name: 'Konto erstellen', exact: true })).toBeVisible();
		await code.fill('12345678');
		await expect(page.locator('#auth-code-error')).toContainText('Code falsch oder abgelaufen');

		await page.getByRole('button', { name: 'Andere E-Mail-Adresse verwenden' }).click();
		await expect(page.getByLabel('Dein Name')).toHaveValue('Mina');
		await expect(page.getByLabel('E-Mail-Adresse')).toHaveValue('Neu@Example.invalid');
	});
});

test.describe('invitation for someone new', () => {
	skipUnlessDbDown();

	// The flat of the fixture invitation, which the server names before the page mocks can.
	const WG_NAME = 'Kastanienallee 12';

	test('leads from the link over the join button and a new account into the flat', async ({
		page,
	}) => {
		const token = 'fixture-invite-token01';
		await page.setViewportSize({ width: 360, height: 640 });
		await page.route(`**/api/wg/invites/${token}/preview`, (route) =>
			route.fulfill({ json: { wgName: WG_NAME, inviterName: 'Mika', memberCount: 2 } }),
		);
		await page.route(`**/api/wg/invites/${token}`, (route) =>
			route.fulfill({ json: { wg: { name: WG_NAME, shareCode: FIXTURE_WG.shareCode } } }),
		);
		await page.route('**/api/wg/mine', (route) => route.fulfill({ json: { wgs: [] } }));
		await page.route('**/api/auth/code-request', (route) => route.fulfill({ json: { ok: true } }));
		await page.route('**/api/auth/code-verify', async (route) => {
			// The real route sets the session cookies and this hint; the middleware keeps the hint only
			// next to a session cookie. The other project name stops the server from checking it.
			const url = new URL(route.request().url()).origin;
			await page.context().addCookies([
				{ name: 'sb-mock-auth-token', value: 'mock', url },
				{ name: 'manawg_signed_in', value: '1', url },
			]);
			await route.fulfill({ json: { sessionEstablished: true } });
		});
		await page.route('**/api/auth/identities', (route) =>
			route.fulfill({
				json: { email: 'neu@example.invalid', hasPassword: false, hasGoogle: false, name: 'Neu' },
			}),
		);
		let joinedWith: unknown;
		await page.route('**/api/wg/*/members', (route) => {
			joinedWith = route.request().postDataJSON();
			return route.fulfill({ json: { member: { id: 'm1', name: 'Neu', role: 'member' } } });
		});

		await page.goto(`/invite/${token}`);
		await expect(page.getByRole('heading', { name: WG_NAME, exact: true, level: 1 })).toBeVisible();
		await expect(page.getByText('Mika lädt dich ein', { exact: true })).toBeVisible();
		await page.getByRole('link', { name: 'WG beitreten', exact: true }).click();

		await expect(page).toHaveURL(`/signup?next=${encodeURIComponent(`/invite/${token}`)}`);
		await expect(page.getByText(`Mika lädt dich in die WG „${WG_NAME}“ ein`)).toBeVisible();
		await expect(page.getByRole('button', { name: 'Mit Google registrieren' })).toBeVisible();
		await page.getByLabel('Dein Name').fill('Neu');
		await page.getByLabel('E-Mail-Adresse').fill('neu@example.invalid');
		await page.getByRole('button', { name: 'Weiter', exact: true }).click();
		const flat = page.waitForRequest((request) =>
			new URL(request.url()).pathname.endsWith(`/wg/${FIXTURE_WG.shareCode}`),
		);
		// The last digit submits the form; back on the invitation the join follows by itself.
		await page.getByLabel('8-stelliger Code').fill('12345678');
		await flat;
		expect(joinedWith).toEqual({ name: 'Neu', inviteToken: token });
	});

	// The server renders the page complete for a visitor without a session cookie only.
	test('without scripts the invitation names the flat and its button leads to the sign-up', async ({
		browser,
		baseURL,
	}) => {
		const context = await browser.newContext({
			javaScriptEnabled: false,
			...(baseURL ? { baseURL } : {}),
		});
		const page = await context.newPage();
		await page.goto('/invite/fixture-invite-token01');
		await expect(page.getByRole('heading', { name: WG_NAME, exact: true, level: 1 })).toBeVisible();
		await expect(page.getByText('Mika lädt dich ein', { exact: true })).toBeVisible();
		await page.getByRole('link', { name: 'WG beitreten', exact: true }).click();
		await expect(page).toHaveURL('/signup?next=%2Finvite%2Ffixture-invite-token01');
		await context.close();
	});

	test('a session cookie or a dead link leaves the page to the browser', async ({ request }) => {
		const joinLink = 'href="/signup?next=';
		const html = async (token: string, headers: Record<string, string> = {}) =>
			(await request.get(`/invite/${token}`, { headers })).text();
		expect(await html('fixture-invite-token01')).toContain(joinLink);
		expect(
			await html('fixture-invite-token01', { cookie: 'sb-mock-auth-token=mock' }),
		).not.toContain(joinLink);
		expect(await html('expired-invite-token-1')).not.toContain(joinLink);
	});
});

test.describe('entry account switch', () => {
	skipUnlessDbDown();

	test.describe('Neu account switch state reset', () => {
		test('does not restore the previous account draft after switching accounts', async ({
			page,
		}) => {
			await mockNoWgs(page);
			await page.route('**/api/auth/sign-out', (route) =>
				route.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' }),
			);

			await page.goto('/login');
			await page.getByRole('button', { name: 'Neue WG erstellen', exact: true }).click();
			await page.getByLabel('WG-Name').fill('Altes Konto');
			await page.getByLabel('Dein Anzeigename').fill('Altes Profil');
			await page.getByRole('button', { name: 'Mit anderem Konto anmelden', exact: true }).click();

			await expect(page.getByLabel('E-Mail-Adresse')).toBeVisible();
			await page.reload();
			await page.getByRole('button', { name: 'Neue WG erstellen', exact: true }).click();
			await expect(page.getByLabel('WG-Name')).toHaveValue('');
			await expect(page.getByLabel('Dein Anzeigename')).toHaveValue('');
		});
	});
});

test.describe('auth sign-out intent', () => {
	skipUnlessDbDown();

	test('restores create intent from the URL after signing out', async ({ page }) => {
		await mockNoWgs(page);

		await page.goto('/login?action=create');
		await page.getByRole('button', { name: 'Mit anderem Konto anmelden', exact: true }).click();

		await expect(page.getByText('Melde dich an, danach erstellst du deine neue WG.')).toBeVisible();
	});

	test('forwards an invitation link on the start page to the invitation page', async ({ page }) => {
		await mockNoWgs(page);

		await page.goto('/login?invite=fixture-invite-token01');

		await expect(page).toHaveURL('/invite/fixture-invite-token01');
	});
});

test.describe('auth invalid field focus', () => {
	skipUnlessDbDown();

	test('sign-up moves focus to the first invalid field after a failed submit', async ({ page }) => {
		await page.goto('/signup');
		const submit = page.getByRole('button', { name: 'Weiter', exact: true });
		await submit.click();
		const name = page.getByLabel('Dein Name');
		await expect(name).toHaveAttribute('aria-invalid', 'true');
		await expect(name).toBeFocused();

		await name.fill('Mina');
		await submit.click();
		await expect(page.getByLabel('E-Mail-Adresse')).toHaveAttribute('aria-invalid', 'true');
		await expect(page.getByLabel('E-Mail-Adresse')).toBeFocused();
	});

	test('sign-up refocuses the invalid field when the same error repeats', async ({ page }) => {
		await page.goto('/signup');
		const submit = page.getByRole('button', { name: 'Weiter', exact: true });
		await submit.click();
		await expect(page.getByLabel('Dein Name')).toBeFocused();

		await page.getByLabel('E-Mail-Adresse').fill('mina@example.invalid');
		await submit.click();
		await expect(page.getByLabel('Dein Name')).toBeFocused();
	});

	test('password sign-in moves focus to the e-mail field after an empty submit', async ({
		page,
	}) => {
		await page.goto('/login');
		await page.getByRole('button', { name: 'Mit Passwort anmelden', exact: true }).click();
		await page
			.locator('form')
			.filter({ has: page.locator('#auth-email') })
			.getByRole('button', { name: 'Anmelden', exact: true })
			.click();
		await expect(page.locator('#auth-email')).toHaveAttribute('aria-invalid', 'true');
		await expect(page.locator('#auth-email')).toBeFocused();
	});

	test('password sign-in moves focus to the password field once the e-mail is valid', async ({
		page,
	}) => {
		await page.goto('/login');
		await page.getByRole('button', { name: 'Mit Passwort anmelden', exact: true }).click();
		const submit = page
			.locator('form')
			.filter({ has: page.locator('#auth-email') })
			.getByRole('button', { name: 'Anmelden', exact: true });
		await submit.click();
		await expect(page.locator('#auth-email')).toBeFocused();

		await page.locator('#auth-email').fill('mina@example.invalid');
		await submit.click();
		await expect(page.locator('#auth-password')).toHaveAttribute('aria-invalid', 'true');
		await expect(page.locator('#auth-password')).toBeFocused();
	});

	test('forgot-password asks for the address with the typed one filled in', async ({ page }) => {
		await page.goto('/login');
		await page.getByRole('button', { name: 'Mit Passwort anmelden', exact: true }).click();
		await page.locator('#auth-email').fill('mina@example.invalid');
		await page.getByRole('button', { name: 'Passwort vergessen?' }).click();
		await expect(
			page.getByRole('heading', { name: 'Passwort zurücksetzen', level: 1 }),
		).toBeVisible();
		await expect(page.getByLabel('E-Mail-Adresse')).toHaveValue('mina@example.invalid');
		await expect(page.getByRole('button', { name: 'Link senden', exact: true })).toBeVisible();
	});

	test('reset request page focuses the e-mail field on every invalid submit', async ({ page }) => {
		await page.goto('/auth/reset');
		const email = page.locator('#reset-request-email');
		await email.fill('nope');
		const submit = page.getByRole('button', { name: 'Link senden', exact: true });
		await submit.click();
		await expect(email).toHaveAttribute('aria-invalid', 'true');
		await expect(email).toBeFocused();

		await submit.focus();
		await submit.click();
		await expect(email).toBeFocused();
	});
});

test.describe('auth code request mail failure', () => {
	skipUnlessDbDown();

	async function requestCodeWithServerFault(page: Page, field: string, button: string) {
		await page.route('**/api/auth/code-request', (route) =>
			route.fulfill({
				status: 500,
				contentType: 'application/json',
				body: JSON.stringify({ error: 'unexpected_failure' }),
			}),
		);
		await page.goto('/login');
		await page.getByLabel(field).fill('mina@example.invalid');
		await page.getByRole('button', { name: button }).click();
	}

	test('names the failed mail send instead of a failed sign-in', async ({ page }) => {
		await requestCodeWithServerFault(page, 'E-Mail-Adresse', 'Code per E-Mail senden');
		await expect(page.locator('#auth-code-error')).toContainText(
			'Die E-Mail konnte gerade nicht gesendet werden',
		);
	});

	test('names the failed mail send in English', async ({ page, baseURL }) => {
		await page.context().addCookies([{ name: 'manawg_locale', value: 'en', url: `${baseURL}/` }]);
		await requestCodeWithServerFault(page, 'Email address', 'Send code by email');
		await expect(page.locator('#auth-code-error')).toContainText(
			'The email could not be sent right now',
		);
	});
});

test.describe('translated page', () => {
	skipUnlessDbDown();

	// Chrome's translator swaps text nodes for <font> wrappers; without the guard, React's next
	// update throws NotFoundError and the error screen replaces the form.
	test('the sign-in form survives a submit after its text nodes were replaced', async ({
		page,
	}) => {
		await page.route('**/api/auth/**', (route) =>
			route.fulfill({ status: 400, json: { error: 'invalid_credentials' } }),
		);
		await page.goto('/login');
		const email = page.getByLabel('E-Mail-Adresse');
		await email.fill('mina@example.invalid');
		await page.evaluate(() => {
			const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
			const texts: Node[] = [];
			while (walker.nextNode()) texts.push(walker.currentNode);
			for (const text of texts) {
				if (!text.textContent?.trim() || text.parentElement?.closest('script, style')) continue;
				const font = document.createElement('font');
				font.textContent = text.textContent;
				text.parentNode?.replaceChild(font, text);
			}
		});

		const answered = page.waitForResponse('**/api/auth/code-request');
		await page.getByRole('button', { name: 'Code per E-Mail senden' }).click();
		await answered;

		await expect(email).toBeVisible();
		await expect(page.getByRole('alert').first()).toBeVisible();
		await expect(page.getByText('Etwas ist schiefgelaufen')).toHaveCount(0);
	});
});
