// English entry and auth: landing, discovery pages, sign-in, registration, invitation and password reset.
// Why: These screens are the first contact for an English-speaking flatmate; German chrome here loses them.

import { expect, type Page, test } from '@playwright/test';
import {
	FIXTURE_WG,
	mockNoWgs,
	seedLocalAccount,
	setupMember,
	skipUnlessFixtures,
	waitForHydration,
} from './support/helpers';
import { expectNoGermanChrome, expectNoHorizontalOverflow, setEnglishLocale } from './support/i18n';

const TOKEN = 'aB3_-xYz09aB3_-xYz09kQ';
const SCHEMES = ['light', 'dark'] as const;
const WIDTHS = [320, 390] as const;

// Slug, English title and description of the ten public discovery pages.
const DISCOVERY_PAGES = [
	['expenses', 'Expenses', 'One person pays, the app splits it and works out who owes whom.'],
	['shopping', 'Shopping', 'One list for everyone. Whoever is in the shop ticks things off.'],
	['pinboard', 'Noticeboard', 'News and questions that everyone should see.'],
	['chores', 'Cleaning rota', 'Every task has a person and a date.'],
	[
		'recurring',
		'Fixed costs',
		'Set up rent, electricity and internet once and split them every month.',
	],
	['reminders', 'Reminders', 'Remind someone of an open amount with one tap instead of asking.'],
	['supplies', 'Supplies', 'See what is running low before it runs out.'],
	['calendar', 'Calendar', 'Events, visitors and who is away when.'],
	['activity', 'Activity', 'Who added or finished what most recently.'],
	['chat', 'Chat', 'Settle something quickly with everyone in the flat.'],
] as const;
const DISCOVER_SUFFIX = 'The flat app for expenses, cleaning rota, shopping and noticeboard.';

const TWO_FLATS = [
	{ id: FIXTURE_WG.id, code: FIXTURE_WG.shareCode, name: 'Altbau', memberId: FIXTURE_WG.memberId },
	{ id: 'second-flat', code: 'SMKETEST', name: 'Dachgeschoss', memberId: 'second-member' },
];

// German entry vocabulary the shared list lacks; a word only matches when no letter touches it.
const GERMAN_ENTRY_WORDS = [
	'Anmeldung',
	'Beispiel',
	'Datenschutzerklärung',
	'Konto',
	'Registrierung',
	'Rechtliches',
	'Weiter',
];
const GERMAN_ENTRY_PATTERN = new RegExp(
	GERMAN_ENTRY_WORDS.map((word) => `(?<![\\p{L}])${word}(?![\\p{L}])`).join('|'),
	'u',
);

/** Checks the page language, the shared German chrome list and the entry vocabulary above. */
async function expectEnglishPage(page: Page, width: number): Promise<void> {
	await expect(page.locator('html')).toHaveAttribute('lang', 'en-GB');
	const text = await page.locator('body').innerText();
	expect(GERMAN_ENTRY_PATTERN.exec(text)?.[0], 'German entry word in English text').toBe(undefined);
	await expectNoGermanChrome(page);
	if (width === 320) await expectNoHorizontalOverflow(page);
}

async function guestSession(page: Page): Promise<void> {
	await setupMember(page);
	await page.route('**/api/wg/mine', (route) =>
		route.fulfill({ status: 401, json: { error: 'auth_required', code: 'auth_required' } }),
	);
	await page.route(`**/api/wg/invites/${TOKEN}`, (route) =>
		route.fulfill({ status: 401, json: { error: 'auth_required', code: 'auth_required' } }),
	);
	await page.route(`**/api/wg/invites/${TOKEN}/preview`, (route) =>
		route.fulfill({ status: 200, json: { wgName: 'Altbau', inviterName: 'Mika' } }),
	);
}

test.describe('entry and auth in English', () => {
	skipUnlessFixtures();

	for (const colorScheme of SCHEMES) {
		for (const width of WIDTHS) {
			test(`signed-out pages render English at ${width}px (${colorScheme})`, async ({
				context,
				page,
				baseURL,
			}) => {
				test.setTimeout(180_000);
				await setEnglishLocale(context, baseURL ?? 'http://localhost:3101');
				await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
				await page.setViewportSize({ width, height: 780 });
				await guestSession(page);

				await page.goto('/');
				await expect(
					page.getByRole('heading', {
						name: 'Chores, shopping and money for your flat',
						level: 1,
					}),
				).toBeVisible({ timeout: 60_000 });
				await expect(page.getByRole('heading', { name: 'What is inside' })).toBeVisible();
				await expect(page.getByRole('link', { name: 'Create account' }).first()).toBeVisible();
				// The fixture server is not the official instance, so only the project link shows.
				await expect(page.getByRole('link', { name: 'About ManaWG' })).toBeVisible();
				await expect(page.getByRole('link', { name: 'Legal notice' })).toBeVisible();
				await expectEnglishPage(page, width);

				await page.goto('/discover/expenses');
				await expect(page.getByRole('heading', { name: 'Expenses', level: 1 })).toBeAttached({
					timeout: 60_000,
				});
				await expect(page.getByText('Example', { exact: true })).toBeVisible();
				await expect(
					page
						.getByRole('navigation', { name: 'Public main navigation' })
						.getByRole('link', { name: 'Money' }),
				).toHaveAttribute('aria-current', 'page');
				await expectEnglishPage(page, width);

				await page.goto('/login');
				await expect(page.getByRole('heading', { name: 'Sign in', level: 1 })).toBeVisible({
					timeout: 60_000,
				});
				await expect(page.getByRole('button', { name: 'Send code by email' })).toBeVisible();
				await expect(page.getByRole('button', { name: 'Sign in with Google' })).toBeVisible();
				await expect(
					page.getByText('By signing in, you accept our terms and the privacy policy.'),
				).toBeVisible();
				await page.getByRole('button', { name: 'Sign in with a password' }).click();
				await expect(page.getByRole('button', { name: 'Forgot your password?' })).toBeVisible();
				await expect(
					page.getByRole('button', { name: 'Sign in with an email code' }),
				).toBeVisible();
				await expectEnglishPage(page, width);

				await page.goto('/signup');
				await expect(page.getByRole('heading', { name: 'Create account', level: 1 })).toBeVisible({
					timeout: 60_000,
				});
				await expect(page.getByRole('button', { name: 'Register with Google' })).toBeVisible();
				await expect(
					page.getByText('By registering, you accept our terms and the privacy policy.'),
				).toBeVisible();
				await expect(page.getByText('Already have an account?')).toBeVisible();
				await expectEnglishPage(page, width);

				await page.goto(`/invite/${TOKEN}`);
				await expect(
					page.getByRole('heading', { name: 'Altbau', exact: true, level: 1 }),
				).toBeVisible({
					timeout: 60_000,
				});
				await expect(page.getByText('Mika invites you', { exact: true })).toBeVisible();
				await expect(
					page.getByText(
						'Shared expenses, chore rota and shopping list. Free, no ads, no password.',
					),
				).toBeVisible();
				await expect(page.getByRole('button', { name: 'Register with Google' })).toBeVisible();
				await expect(page.getByRole('link', { name: 'Create account', exact: true })).toBeVisible();
				await expect(page.getByRole('link', { name: 'I already have an account' })).toBeVisible();
				await expectEnglishPage(page, width);

				await page.goto('/auth/reset');
				await expect(page.getByRole('heading', { name: 'Reset password', level: 1 })).toBeVisible({
					timeout: 60_000,
				});
				await expect(
					page.getByText('No link, or has it expired? We will send you a new one.'),
				).toBeVisible();
				await expect(page.getByRole('button', { name: 'Send link' })).toBeVisible();
				await expectEnglishPage(page, width);
			});

			test(`signed-in pages without a flat render English at ${width}px (${colorScheme})`, async ({
				context,
				page,
				baseURL,
			}) => {
				test.setTimeout(180_000);
				await setEnglishLocale(context, baseURL ?? 'http://localhost:3101');
				await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
				await page.setViewportSize({ width, height: 780 });
				await setupMember(page);
				await mockNoWgs(page);
				await page.route(`**/api/wg/invites/${TOKEN}`, (route) =>
					route.fulfill({
						status: 200,
						json: { wg: { name: 'Altbau', shareCode: FIXTURE_WG.shareCode } },
					}),
				);

				await page.goto('/');
				await expect(
					page.getByRole('button', { name: 'Sign in with a different account' }),
				).toBeVisible({
					timeout: 60_000,
				});
				await expect(page.getByRole('link', { name: 'Create flat' }).first()).toBeVisible();
				await expectEnglishPage(page, width);

				await page.goto('/login');
				await expect(page.getByRole('heading', { name: 'Your flat', level: 1 })).toBeVisible({
					timeout: 60_000,
				});
				await expect(
					page.getByText(
						'You do not have a flat yet. Create a new one or join with an invitation.',
					),
				).toBeVisible();
				await expectEnglishPage(page, width);
				await page.getByRole('button', { name: 'Join with an invitation' }).click();
				await expect(page.getByLabel('Invite link')).toBeVisible();
				await expect(page.getByRole('button', { name: 'Open invitation' })).toBeVisible();
				await expectEnglishPage(page, width);

				await page.goto('/login?action=create');
				await expect(
					page.getByRole('heading', { name: 'Create a new flat', level: 1 }),
				).toBeVisible({
					timeout: 60_000,
				});
				await expect(page.getByLabel('Flat name')).toBeVisible();
				await expect(page.getByLabel('Your display name')).toBeVisible();
				await page.getByRole('button', { name: 'Create flat', exact: true }).click();
				await expect(page.getByText('The flat name is missing.')).toBeVisible();
				await expectEnglishPage(page, width);

				await page.goto(`/invite/${TOKEN}`);
				await expect(
					page.getByRole('heading', { name: 'Altbau', exact: true, level: 1 }),
				).toBeVisible({ timeout: 60_000 });
				await expect(page.getByText('Your flatmates will see you under this name.')).toBeVisible();
				await expect(page.getByRole('button', { name: 'Join', exact: true })).toBeVisible();
				await expect(page.getByLabel('Your display name')).toBeVisible();
				await expectEnglishPage(page, width);

				await page.goto('/invite/not-a-valid-token');
				await expect(
					page.getByRole('heading', { name: 'Invitation not valid', level: 1 }),
				).toBeVisible({
					timeout: 60_000,
				});
				await expect(page.getByRole('link', { name: 'Go to your flats' })).toBeVisible();
				await expectEnglishPage(page, width);
			});

			test(`signed-out states and errors render English at ${width}px (${colorScheme})`, async ({
				context,
				page,
				baseURL,
			}) => {
				test.setTimeout(240_000);
				await setEnglishLocale(context, baseURL ?? 'http://localhost:3101');
				await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
				await page.setViewportSize({ width, height: 780 });
				await guestSession(page);

				for (const [slug, title, description] of DISCOVERY_PAGES) {
					await page.goto(`/discover/${slug}`);
					await expect(page.getByRole('heading', { name: title, level: 1 })).toBeAttached({
						timeout: 60_000,
					});
					await expect(page).toHaveTitle(new RegExp(`^${title}`));
					await expect(page.locator('meta[name="description"]')).toHaveAttribute(
						'content',
						`${description} ${DISCOVER_SUFFIX}`,
					);
					await expectEnglishPage(page, width);
				}

				// Failed callback and malformed invitation notices on the sign-in page.
				await page.goto('/login?error=auth_callback&invite=bad');
				await expect(page.getByText(/^The link could not be used\. It has expired/)).toBeVisible({
					timeout: 60_000,
				});
				await expect(page.getByText(/^This invite link is incomplete or not valid/)).toBeVisible();
				// The server sends the title; a title set only after hydration can be overwritten.
				const signInHtml = await (await page.request.get('/login')).text();
				expect(signInHtml).toContain('<title>Sign in — ManaWG</title>');
				await expect(page).toHaveTitle('Sign in — ManaWG');
				await expectEnglishPage(page, width);
				await page.goto('/?invite=bad');
				await expect(page.getByText(/^This invite link is incomplete or not valid/)).toBeVisible({
					timeout: 60_000,
				});
				await expectEnglishPage(page, width);

				// Email sign-up: local validation, a throttled server answer, then the code step.
				let signUpCalls = 0;
				await page.route('**/api/auth/code-request', (route) => {
					signUpCalls += 1;
					return signUpCalls === 1
						? route.fulfill({ status: 429, json: { error: 'rate_limited', code: 'rate_limited' } })
						: route.fulfill({ status: 200, json: { ok: true } });
				});
				await page.goto('/signup');
				await waitForHydration(page, 'form');
				await expect(
					page.getByText('We email you a code. You do not need a password.'),
				).toBeVisible();
				const submitSignUp = page.getByRole('button', { name: 'Continue', exact: true });
				await submitSignUp.click();
				await expect(page.getByText('Enter your name.')).toBeVisible();
				await page.getByLabel('Your name').fill('Mina');
				await page.getByLabel('Email address').fill('mina@example.invalid');
				await submitSignUp.click();
				await expect(page.getByText('Too many attempts. Wait a moment.')).toBeVisible();
				await expectEnglishPage(page, width);
				await submitSignUp.click();
				await expect(
					page.getByText('Sent to mina@example.invalid.', { exact: true }),
				).toBeVisible();
				await expect(page.getByText('Nothing there? Check your spam folder.')).toBeVisible();
				await expect(page.getByRole('heading', { name: 'Enter the code' })).toBeVisible();
				await expect(page.getByRole('button', { name: /^Resend code in \d+ s$/ })).toBeDisabled();
				await expect(
					page.getByRole('button', { name: 'Create account', exact: true }),
				).toBeVisible();
				await expectEnglishPage(page, width);
				await page.getByRole('button', { name: 'Use a different email address' }).click();
				await expect(page.getByLabel('Your name')).toBeVisible();
				await page.unroute('**/api/auth/code-request');

				// Email code: validation, sent state with the sign-up link, wrong code.
				await page.route('**/api/auth/code-request', (route) =>
					route.fulfill({ status: 200, json: { ok: true } }),
				);
				await page.route('**/api/auth/code-verify', (route) =>
					route.fulfill({ status: 403, json: { error: 'otp_expired', code: 'otp_expired' } }),
				);
				await page.goto('/login');
				await page.getByLabel('Email address').fill('mina@example.invalid');
				await page.getByRole('button', { name: 'Send code by email' }).click();
				const code = page.getByLabel('8-digit code');
				await expect(code).toBeVisible({ timeout: 60_000 });
				await expect(
					page.getByText('Sent to mina@example.invalid, provided there is an account.'),
				).toBeVisible();
				await expect(page.getByText('No account yet?')).toBeVisible();
				await expect(page.getByRole('link', { name: 'Create account', exact: true })).toBeVisible();
				await expect(page.getByRole('button', { name: /^Resend code in \d+ s$/ })).toBeDisabled();
				await code.fill('123');
				await page.getByRole('button', { name: 'Sign in', exact: true }).click();
				await expect(page.getByText('Enter the 8-digit code from the email.')).toBeVisible();
				await code.fill('12345678');
				await expect(
					page.getByText('The code is wrong or has expired. Request a new one.'),
				).toBeVisible();
				await expectEnglishPage(page, width);

				// Password sign-in: invalid input, wrong credentials, unconfirmed address, reset mail.
				let signInError = 'invalid_credentials';
				await page.route('**/api/auth/sign-in', (route) =>
					route.fulfill({ status: 400, json: { error: signInError, code: signInError } }),
				);
				await page.route('**/api/auth/resend', (route) =>
					route.fulfill({ status: 200, json: { ok: true } }),
				);
				await page.route('**/api/auth/password-reset', (route) =>
					route.fulfill({ status: 200, json: { ok: true } }),
				);
				await page.goto('/login');
				await page.getByRole('button', { name: 'Sign in with a password' }).click();
				const passwordPanel = page.getByRole('region', { name: 'Sign in with a password' });
				await passwordPanel.getByRole('button', { name: 'Sign in', exact: true }).click();
				await expect(page.getByText('Enter a valid email address.')).toBeVisible();
				await expect(
					page.getByText('Enter your password. It has at least 6 characters.'),
				).toBeVisible();
				await passwordPanel.getByLabel('Email address').fill('mina@example.invalid');
				await passwordPanel.getByLabel('Password', { exact: true }).fill('wrong-password');
				await passwordPanel.getByRole('button', { name: 'Sign in', exact: true }).click();
				await expect(page.getByText(/^The email address or password is incorrect/)).toBeVisible();
				signInError = 'email_not_confirmed';
				await passwordPanel.getByRole('button', { name: 'Sign in', exact: true }).click();
				await expect(page.getByText(/^Your email address is not confirmed yet/)).toBeVisible();
				await page.getByRole('button', { name: 'Resend confirmation email' }).click();
				await expect(
					page.getByText(
						/^If this address is waiting for confirmation, we have sent the email again/,
					),
				).toBeVisible();
				await expectEnglishPage(page, width);
				await page.getByRole('button', { name: 'Forgot your password?' }).click();
				await expect(page.getByText(/^We send you a link/)).toBeVisible();
				await page.getByRole('button', { name: 'Send link' }).click();
				await expect(page.getByRole('heading', { name: 'Check your inbox' })).toBeVisible();
				await expect(
					page.getByText(/^If mina@example\.invalid belongs to an account/),
				).toBeVisible();
				await expectEnglishPage(page, width);

				// Reset page without a recovery session: the request form.
				await page.goto('/auth/reset');
				await expect(
					page.getByText('No link, or has it expired? We will send you a new one.'),
				).toBeVisible({ timeout: 60_000 });
				await page.getByLabel('Email address').fill('mina@example.invalid');
				await page.getByRole('button', { name: 'Send link' }).click();
				await expect(
					page.getByText(/^If mina@example\.invalid belongs to an account/),
				).toBeVisible();
				await expectEnglishPage(page, width);
			});

			test(`installed iPhone app shows the English sign-in notice at ${width}px (${colorScheme})`, async ({
				context,
				page,
				baseURL,
			}) => {
				test.setTimeout(180_000);
				await setEnglishLocale(context, baseURL ?? 'http://localhost:3101');
				await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
				await page.setViewportSize({ width, height: 780 });
				await page.addInitScript(() => {
					Object.defineProperty(navigator, 'standalone', { value: true });
					Object.defineProperty(navigator, 'userAgent', {
						get: () =>
							'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15',
					});
				});
				await guestSession(page);
				await page.goto('/login');
				await expect(
					page.getByText(/^On iPhone, the installed app is separate from Safari/),
				).toBeVisible({ timeout: 60_000 });
				await expectEnglishPage(page, width);
			});

			test(`signed-in membership, notices and dialogs render English at ${width}px (${colorScheme})`, async ({
				context,
				page,
				baseURL,
			}) => {
				test.setTimeout(180_000);
				await setEnglishLocale(context, baseURL ?? 'http://localhost:3101');
				await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
				await page.setViewportSize({ width, height: 780 });
				await setupMember(page);
				await seedLocalAccount(page);
				await page.addInitScript(
					(action) => localStorage.setItem('manawg:offline-actions', JSON.stringify([action])),
					{
						id: `shopping:${FIXTURE_WG.shareCode}:unsent`,
						idempotencyKey: '11111111-1111-4111-8111-111111111111',
						type: 'shopping.create',
						wgId: FIXTURE_WG.id,
						shareCode: FIXTURE_WG.shareCode,
						memberId: FIXTURE_WG.memberId,
						createdAt: new Date().toISOString(),
						payload: { name: 'Oat milk', quantity: '1' },
					},
				);
				await mockNoWgs(page);
				// Syncing the unsent action fails, so signing out has to ask before discarding it.
				await page.route(`**/api/wg/${FIXTURE_WG.shareCode}/**`, (route) => route.abort());
				await page.route('**/api/wg/mine', (route) =>
					route.fulfill({ status: 200, json: { wgs: TWO_FLATS } }),
				);

				await page.goto('/?left=1&deleted=1&accountDeletion=pending');
				await expect(page.getByRole('heading', { name: 'Your flats' })).toBeVisible({
					timeout: 60_000,
				});
				await expect(page.getByRole('link', { name: /Altbau/ })).toBeVisible();
				await expect(page.getByRole('link', { name: /Dachgeschoss/ })).toBeVisible();
				await expect(page.getByText('Account is being deleted')).toBeVisible();
				await expect(page.getByText(/^ManaWG has removed your access to all flats/)).toBeVisible();
				await expect(page.getByText('Flat deleted')).toBeVisible();
				await expect(page.getByText('You have left the flat')).toBeVisible();
				await expectEnglishPage(page, width);

				await page.goto('/login?reason=moved_out&next=/wg/ABCD2345');
				await expect(
					page.getByText(
						'You are marked as moved out of flat ABCD2345. An admin can reactivate you.',
					),
				).toBeVisible({ timeout: 60_000 });
				await expect(page.getByRole('heading', { name: 'Your flats', level: 1 })).toBeVisible();
				await expect(page.getByRole('button', { name: 'Create a new flat' })).toBeVisible();
				await expect(page.getByRole('button', { name: 'Join with an invitation' })).toBeVisible();
				await expectEnglishPage(page, width);
				await page.goto('/login?next=/wg/ABCD2345');
				await expect(page.getByText(/^The link to flat ABCD2345 is out of date/)).toBeVisible({
					timeout: 60_000,
				});
				await expectEnglishPage(page, width);

				await page.getByRole('button', { name: 'Sign in with a different account' }).click();
				const dialog = page.getByRole('dialog');
				await expect(dialog.getByText('Unsent actions')).toBeVisible({ timeout: 60_000 });
				await expect(
					dialog.getByText('1 unsent action will be lost when you sign out.'),
				).toBeVisible();
				await expect(dialog.getByRole('button', { name: 'Sign out anyway' })).toBeVisible();
				await expectEnglishPage(page, width);
			});

			test(`created flat shows the English invitation step at ${width}px (${colorScheme})`, async ({
				context,
				page,
				baseURL,
			}) => {
				test.setTimeout(180_000);
				await setEnglishLocale(context, baseURL ?? 'http://localhost:3101');
				await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
				await page.setViewportSize({ width, height: 780 });
				await setupMember(page);
				await mockNoWgs(page);
				await page.route('**/api/wg', (route) =>
					route.request().method() === 'POST'
						? route.fulfill({
								status: 201,
								json: {
									wg: { shareCode: FIXTURE_WG.shareCode, name: 'Altbau' },
									creator: { id: FIXTURE_WG.memberId },
								},
							})
						: route.fallback(),
				);
				let inviteCalls = 0;
				await page.route(`**/api/wg/${FIXTURE_WG.shareCode}/invites`, (route) => {
					inviteCalls += 1;
					return inviteCalls === 1
						? route.fulfill({ status: 500, json: { error: 'server_error' } })
						: route.fulfill({
								status: 201,
								json: {
									id: 'invite-1',
									url: `https://app.manawg.com/invite/${TOKEN}`,
									expiresAt: new Date(Date.now() + 7 * 86_400_000).toISOString(),
								},
							});
				});

				await page.goto('/login?action=create');
				await page.getByLabel('Flat name').fill('Altbau');
				await page.getByLabel('Your display name').fill('Mina');
				await page.getByRole('button', { name: 'Create flat', exact: true }).click();
				await expect(page.getByRole('heading', { name: 'Altbau', level: 1 })).toBeVisible({
					timeout: 60_000,
				});
				await expect(page.getByText('Flat created', { exact: true })).toBeVisible();
				await expect(page.getByRole('button', { name: 'Try again' })).toBeVisible();
				await expectEnglishPage(page, width);
				await page.getByRole('button', { name: 'Try again' }).click();
				await expect(page.getByRole('button', { name: 'Copy invite link' })).toBeEnabled();
				await expect(
					page.getByText(
						'Bring your flatmates in: the cleaning rota and expenses need at least two.',
					),
				).toBeVisible();
				await expect(page.getByText('This is what your flatmates receive:')).toBeVisible();
				await expect(page.getByText('(The link is valid for 14 days.)')).toBeVisible();
				// The main action is the share sheet where the browser has one, WhatsApp otherwise.
				await expect(
					page
						.getByRole('link', { name: /Share via WhatsApp/ })
						.or(page.getByRole('button', { name: 'Invite flatmates' })),
				).toBeVisible();
				await expect(page.getByRole('button', { name: 'Invite later' })).toBeVisible();
				await expectEnglishPage(page, width);
			});
		}
	}
});
