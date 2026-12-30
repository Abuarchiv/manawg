import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { run, secret, userAgent, uuid } from './analytics-fake-browser.mjs';

const root = new URL('../src/', import.meta.url);
const [createFlow, joinFlow, invitePage, pwa] = await Promise.all([
	readFile(new URL('app/login/use-create-wg.ts', root), 'utf8'),
	readFile(new URL('app/invite/[token]/use-invite-join.ts', root), 'utf8'),
	readFile(new URL('app/invite/[token]/InviteClient.tsx', root), 'utf8'),
	readFile(new URL('components/app/PwaRegister.tsx', root), 'utf8'),
]);
const onboarding = createFlow + joinFlow;

// Activation and funnel steps beyond $pageview. Only invite_join_failed (a code),
// auth_failed (a step and a code), invite_card_shared and invite_step_shared (a share method) carry a property.
const PRODUCT_EVENTS = [
	'wg_created',
	'wg_joined',
	'signup_started',
	'signup_form_used',
	'google_started',
	'auth_failed',
	'signup_submitted',
	'signup_confirmed',
	'login_completed',
	'invite_opened',
	'invite_join_clicked',
	'invite_join_failed',
	'first_expense_created',
	'first_shopping_item_added',
	'first_chore_completed',
	'invite_card_shown',
	'invite_card_shared',
	'solo_invite_shared',
	'invite_card_dismissed',
	'invite_step_shown',
	'invite_step_shared',
	'invite_step_skipped',
	'invite_sheet_shared',
	'invite_share_cancelled',
];
// The share methods each share event may report.
const SHARE_METHODS = {
	invite_card_shared: ['share', 'copy', 'whatsapp', 'qr'],
	solo_invite_shared: ['share', 'copy'],
	invite_sheet_shared: ['share', 'copy'],
	invite_step_shared: ['share', 'copy', 'whatsapp', 'qr'],
};
const env = {
	NODE_ENV: 'production',
	NEXT_PUBLIC_POSTHOG_KEY: 'phc_privacy_test',
	NEXT_PUBLIC_POSTHOG_HOST: 'https://eu.i.posthog.com',
	NEXT_PUBLIC_APP_VERSION: '1.2.3',
};
const common = {
	$cookieless_mode: true,
	$process_person_profile: false,
	$host: 'app.manawg.com',
	$pathname: '/wg/[code]/expenses',
	$raw_user_agent: userAgent,
	$browser: 'Safari',
	$os: 'iOS',
	$device_type: 'Mobile',
	surface: 'browser',
	locale: 'en',
	app_version: '1.2.3',
};
const hostile = {
	email: secret,
	$set: { email: secret },
	$current_url: `https://app.manawg.com/wg/${secret}?code=${secret}`,
	$pathname: `/wg/${secret}`,
	$raw_user_agent: secret,
	distinct_id: secret,
	title: secret,
	url: secret,
};
const source = {
	referrer: `https://www.google.com/search?q=${secret}`,
	location: { search: `?utm_source=hn&ref=${secret}@example.com&code=${secret}` },
};
const campaign = { $referring_domain: 'www.google.com', utm_source: 'hn' };

// The first load is one page view, sent at once, with the referring domain and campaign tags.
const app = run(env, source);
assert.equal(app.sent.length, 1);
assert.deepEqual(app.sent[0], {
	url: 'https://eu.i.posthog.com/i/v0/e/',
	api_key: env.NEXT_PUBLIC_POSTHOG_KEY,
	event: '$pageview',
	uuid,
	timestamp: app.sent[0].timestamp,
	distinct_id: '$posthog_cookieless',
	properties: { ...common, ...campaign },
});
assert.ok(Number.isFinite(Date.parse(app.sent[0].timestamp)));

// The way back from the Google sign-in is not where a visitor came from.
const signedIn = run(env, { referrer: 'https://accounts.google.com/' });
assert.equal(signedIn.sent[0].properties.$referring_domain, undefined);

// Every funnel event carries only the fixed properties and where the visit came from.
for (const event of PRODUCT_EVENTS) {
	app.sent.length = 0;
	app.capture(event, hostile);
	assert.deepEqual(
		app.sent.map((body) => [body.event, body.properties]),
		[
			[
				event,
				{
					...common,
					...campaign,
					...(['invite_join_failed', 'auth_failed'].includes(event) ? { code: 'other' } : {}),
					...(event in SHARE_METHODS ? { method: 'copy' } : {}),
				},
			],
		],
		event,
	);
}
/** The properties one capture sends beyond the common ones. */
function own(event, properties) {
	app.sent.length = 0;
	app.capture(event, properties);
	const extra = { ...app.sent[0].properties };
	for (const key of [...Object.keys(common), ...Object.keys(campaign)]) delete extra[key];
	return JSON.parse(JSON.stringify(extra));
}
// A failure code is forwarded when it is a plain API code; anything else (an address, free text) becomes 'other'.
for (const [code, expected] of [
	['name_taken', 'name_taken'],
	['invite_expired', 'invite_expired'],
	['http_500', 'http_500'],
	['max@example.com', 'other'],
	['Name taken', 'other'],
	[secret, 'other'],
	[`${'a'.repeat(41)}`, 'other'],
	[42, 'other'],
	[undefined, 'other'],
]) {
	assert.deepEqual(
		own('invite_join_failed', { code, ...hostile }),
		{ code: expected },
		String(code),
	);
}
// The share method is one of the event's own words; anything else counts as a copy.
for (const [event, methods] of Object.entries(SHARE_METHODS)) {
	for (const method of ['share', 'copy', 'whatsapp', 'qr', 'email', secret, undefined]) {
		const expected = methods.includes(method) ? method : 'copy';
		assert.deepEqual(own(event, { method, url: secret }), { method: expected });
	}
}
assert.deepEqual(own('signup_submitted', { code: 'x', method: 'share' }), {});
assert.deepEqual(own('feature_used', { feature: 'chores', action: 'complete', name: secret }), {
	feature: 'chores',
	action: 'complete',
});
assert.deepEqual(own('feature_used', { feature: secret, action: secret }), {});
assert.deepEqual(own('error_shown', { boundary: 'wg-chat', message: secret }), {
	boundary: 'wg-chat',
});
assert.deepEqual(own('error_shown', { boundary: secret }), {});
assert.deepEqual(own('auth_failed', { step: 'code_verify', code: 'otp_expired', email: secret }), {
	step: 'code_verify',
	code: 'otp_expired',
});
assert.deepEqual(own('auth_failed', { step: secret, code: secret }), { code: 'other' });
assert.deepEqual(own('prompt_step', { prompt: 'push', step: 'blocked', ...hostile }), {
	prompt: 'push',
	step: 'blocked',
});
assert.deepEqual(own('prompt_step', { prompt: secret, step: secret }), {});
assert.deepEqual(own('pwa_installed', hostile), {});
assert.deepEqual(own('push_enabled', hostile), {});

// Page views after the first name no source; feature use does not either.
app.sent.length = 0;
app.window.history.pushState(null, '', `/wg/${secret}/chores`);
app.window.history.pushState(null, '', `/wg/${secret}/chores`);
app.window.history.replaceState(null, '', `/wg/${secret}/chores?sheet=1`);
app.window.history.replaceState(null, '', `/wg/${secret}/chat`);
app.window.location.pathname = `/invite/${secret}`;
app.emit('popstate');
app.capture('feature_used', { feature: 'chat', action: 'create' });
assert.deepEqual(
	app.sent.map((body) => [body.event, body.properties.$pathname, body.properties.utm_source]),
	[
		['$pageview', '/wg/[code]/chores', undefined],
		['$pageview', '/wg/[code]/chat', undefined],
		['$pageview', '/invite/[token]', undefined],
		['feature_used', '/invite/[token]', undefined],
	],
);
app.sent.length = 0;
app.emit('appinstalled');
assert.equal(app.sent[0].event, 'pwa_installed');

// Web vitals: one event when the page is first hidden, rounded, for the path that was loaded.
app.sent.length = 0;
app.recordWebVital({ name: 'LCP', value: 1234.56 });
app.recordWebVital({ name: 'CLS', value: 0.123456 });
app.recordWebVital({ name: 'INP', value: 80.4 });
app.recordWebVital({ name: 'FCP', value: 900.5 });
app.recordWebVital({ name: 'TTFB', value: 10 });
app.recordWebVital({ name: 'LCP', value: 5, navigationType: 'soft-navigation' });
app.emit('visibilitychange');
assert.equal(app.sent.length, 0, 'a visible page sends nothing');
app.document.visibilityState = 'hidden';
app.emit('visibilitychange');
app.emit('visibilitychange');
assert.deepEqual(
	app.sent.map((body) => [body.event, body.properties]),
	[
		[
			'$web_vitals',
			{
				...common,
				$web_vitals_LCP_value: 1235,
				$web_vitals_CLS_value: 0.123,
				$web_vitals_INP_value: 80,
				$web_vitals_FCP_value: 901,
			},
		],
	],
);

// Page paths keep only the route: household codes, invite tokens and unknown paths are replaced.
for (const [pathname, expected] of [
	['/', '/'],
	['/login', '/login'],
	[`/wg/${secret}`, '/wg/[code]'],
	[`/invite/${secret}`, '/invite/[token]'],
	['/discover/expenses', '/discover/expenses'],
	['/Max.Mustermann@example.com', '/[other]'],
	['/a/b/c/d/e', '/[other]'],
]) {
	assert.equal(run(env, { location: { pathname } }).sent[0].properties.$pathname, expected);
}
app.sent.length = 0;
for (const event of [
	'$identify',
	'$set',
	'$exception',
	'$pageleave',
	'$feature_flag_called',
	'chat_message_sent',
	'chore_created',
	'expense_saved',
	secret,
]) {
	app.capture(event);
}
assert.equal(app.sent.length, 0);

/** A deployment or client that must send nothing, whatever the product does. */
function silent(runEnv, options) {
	const quiet = run(runEnv, options);
	quiet.capture('wg_created');
	quiet.window.history.pushState(null, '', '/login');
	quiet.emit('appinstalled');
	assert.deepEqual(quiet.sent, [], JSON.stringify([runEnv, options]));
}
for (const invalidEnv of [
	{},
	{ ...env, NEXT_PUBLIC_POSTHOG_KEY: '' },
	{ ...env, NEXT_PUBLIC_POSTHOG_HOST: '' },
	...[
		'https://us.i.posthog.com',
		'http://eu.i.posthog.com',
		'https://eu.i.posthog.com.evil.example',
		'https://eu.i.posthog.com/path',
	].map((host) => ({ ...env, NEXT_PUBLIC_POSTHOG_HOST: host })),
]) {
	silent(invalidEnv);
}
// Preview deployments and local builds stay out of the production numbers.
silent({ ...env, NEXT_PUBLIC_SENTRY_ENVIRONMENT: 'preview' });
// Automated browsers (smoke runs, QA, Lighthouse) and crawlers are not visitors.
silent(env, { navigator: { webdriver: true } });
silent(env, { navigator: { userAgent: 'Mozilla/5.0 (compatible; Googlebot/2.1)' } });
silent(env, { navigator: { userAgent: 'Mozilla/5.0 HeadlessChrome/141.0' } });
for (const hostname of ['localhost', '127.0.0.1', '[::1]']) {
	silent(env, { location: { hostname } });
}
// A blocked provider never reaches the product.
assert.doesNotThrow(() => run(env, { blocked: true }).capture('wg_created'));
assert.doesNotMatch(pwa, /posthog|onAuthStateChange|createSupabaseBrowserClient/);

const captureCalls = [...onboarding.matchAll(/posthog\.capture\(([^)]*)\)/g)].map(
	(match) => match[1],
);
assert.deepEqual(captureCalls, [
	"'wg_created'",
	"'invite_join_failed', { code }",
	"'invite_opened'",
	"'invite_join_clicked'",
	"'wg_joined'",
]);

// The guest's join button is a link: nothing but this handler reports its tap.
assert.match(invitePage, /onClick=\{joinAsGuest\}/);
assert.match(joinFlow, /function joinAsGuest\(\): void \{\s*reportJoinClick\(\);/);

// Minimal analytics contract: $pageview, $web_vitals and pwa_installed come from
// shared/lib/analytics itself; otherwise only the permitted captures may exist in product source.
// Scan every product-source capture call so dead events fail closed here
// even though the sender already drops them. The number is how many
// call sites an event may have: the sign-in steps are sent from the client
// calls (core/auth/client.ts) and, for the server-side /auth/callback, once
// from FunnelBeacon; every other event has exactly one site.
const ALLOWED_CAPTURE_EVENTS = new Map(PRODUCT_EVENTS.map((event) => [event, 1]));
ALLOWED_CAPTURE_EVENTS.set('signup_confirmed', 2);
ALLOWED_CAPTURE_EVENTS.set('login_completed', 2);
// Successful writes have one hook (apiFetch); each of the three error boundaries reports itself.
ALLOWED_CAPTURE_EVENTS.set('feature_used', 1);
// Settings and the prompt on the home page; the silent renewal of a subscription does not count.
ALLOWED_CAPTURE_EVENTS.set('push_enabled', 2);
ALLOWED_CAPTURE_EVENTS.set('error_shown', 3);
// Every failed request in core/auth/client.ts, and the page an external sign-in fails back to.
ALLOWED_CAPTURE_EVENTS.set('auth_failed', 2);
// Three steps of the push offer, three of the install card and the opened manual steps.
ALLOWED_CAPTURE_EVENTS.set('prompt_step', 7);
const srcDir = fileURLToPath(root);
async function collectSourceFiles(dir) {
	const entries = await readdir(dir, { withFileTypes: true });
	const files = [];
	for (const entry of entries) {
		const full = path.join(dir, entry.name);
		if (entry.isDirectory()) files.push(...(await collectSourceFiles(full)));
		else if (/\.(ts|tsx|js|jsx|mjs|cjs)$/.test(entry.name)) files.push(full);
	}
	return files;
}
const sourceFiles = (await collectSourceFiles(srcDir)).filter(
	(file) => !/\.(test|spec)\./.test(path.basename(file)),
);
const allCaptures = [];
for (const file of sourceFiles) {
	const content = await readFile(file, 'utf8');
	for (const match of content.matchAll(/posthog\.capture\(\s*['"]([^'"]+)['"]/g)) {
		allCaptures.push(`${path.relative(srcDir, file)}: ${match[1]}`);
	}
}
const allEvents = allCaptures.map((item) => {
	const delimiter = item.lastIndexOf(': ');
	return item.slice(delimiter + 2);
});
const uniqueEvents = [...new Set(allEvents)].sort();
assert.deepEqual(
	uniqueEvents,
	[...ALLOWED_CAPTURE_EVENTS.keys()].sort(),
	`non-activation analytics calls contradict the minimal contract: ${allCaptures.join(', ') || 'none found'}`,
);
for (const [event, sites] of ALLOWED_CAPTURE_EVENTS) {
	assert.equal(
		allEvents.filter((name) => name === event).length,
		sites,
		`${event} must have exactly ${sites} capture call site(s): ${allCaptures.join(', ')}`,
	);
}

process.stdout.write('analytics privacy check passed\n');
