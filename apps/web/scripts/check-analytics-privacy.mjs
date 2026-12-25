import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { transformSync } from 'esbuild';

const root = new URL('../src/', import.meta.url);
const [instrumentation, createFlow, joinFlow, invitePage, pwa] = await Promise.all([
	readFile(new URL('instrumentation-client.ts', root), 'utf8'),
	readFile(new URL('app/login/use-create-wg.ts', root), 'utf8'),
	readFile(new URL('app/invite/[token]/use-invite-join.ts', root), 'utf8'),
	readFile(new URL('app/invite/[token]/InviteClient.tsx', root), 'utf8'),
	readFile(new URL('components/app/PwaRegister.tsx', root), 'utf8'),
]);
const onboarding = createFlow + joinFlow;

// CommonJS with import() turned into require(), so the vm context below can stub each module.
const compiled = transformSync(instrumentation, {
	loader: 'ts',
	format: 'cjs',
	target: 'es2022',
	supported: { 'dynamic-import': false },
}).code;

async function initialize(
	env,
	failImport = false,
	failInit = false,
	location = {},
	webdriver = false,
) {
	const calls = [];
	let imports = 0;
	vm.runInNewContext(
		compiled,
		{
			Date,
			window: {
				location: { hostname: 'app.manawg.com', pathname: `/wg/${secret}/expenses`, ...location },
			},
			navigator: { userAgent: 'ManaWG-privacy-check', webdriver },
			exports: {},
			process: { env },
			console: { warn() {}, error() {} },
			require(name) {
				if (name === '@/core/infra/sentry') return { __esModule: true, initializeSentry() {} };
				assert.equal(name, 'posthog-js');
				imports++;
				if (failImport) throw new Error('provider blocked');
				return {
					__esModule: true,
					default: {
						init(key, config) {
							if (failInit) throw new Error('initialization failed');
							calls.push({ key, config });
						},
					},
				};
			},
		},
		{ timeout: 1000 },
	);
	await new Promise(setImmediate);
	return { calls, imports };
}

const secret = 'private-household-content';
// Activation and funnel steps beyond $pageview. Only invite_join_failed (a code),
// invite_card_shared and invite_step_shared (a share method) carry a property.
const PRODUCT_EVENTS = [
	'wg_created',
	'wg_joined',
	'signup_started',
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
];
// The share methods each share event may report.
const SHARE_METHODS = {
	invite_card_shared: ['share', 'copy', 'whatsapp'],
	solo_invite_shared: ['share', 'copy'],
	invite_step_shared: ['share', 'copy', 'whatsapp'],
};
const env = {
	NODE_ENV: 'production',
	NEXT_PUBLIC_POSTHOG_KEY: 'phc_privacy_test',
	NEXT_PUBLIC_POSTHOG_HOST: 'https://eu.i.posthog.com',
};
const { calls, imports } = await initialize(env);
assert.equal(imports, 1);
assert.equal(calls.length, 1);
assert.equal(calls[0].key, env.NEXT_PUBLIC_POSTHOG_KEY);
const { config } = calls[0];
for (const [name, expected] of Object.entries({
	api_host: env.NEXT_PUBLIC_POSTHOG_HOST,
	cookieless_mode: 'always',
	persistence: 'memory',
	person_profiles: 'never',
	autocapture: false,
	disable_session_recording: true,
	disable_surveys: true,
	advanced_disable_flags: true,
	capture_exceptions: false,
	capture_pageleave: false,
	capture_pageview: 'history_change',
}))
	assert.equal(config[name], expected, `unsafe privacy setting: ${name}`);

assert.equal(typeof config.before_send, 'function');
assert.equal(config.before_send(null), null);
const uuid = '12345678-1234-4234-8234-123456789abc';
const timestamp = new Date('2026-09-03T00:00:00.000Z');
for (const event of ['$pageview', ...PRODUCT_EVENTS]) {
	const cleaned = config.before_send({
		uuid,
		event,
		timestamp,
		$set: { email: secret },
		$set_once: { name: secret },
		$unset: [secret],
		extra: secret,
		properties: {
			$host: secret,
			$raw_user_agent: secret,
			$cookieless_mode: false,
			$process_person_profile: true,
			token: secret,
			distinct_id: secret,
			$session_id: secret,
			$device_id: secret,
			$current_url: `https://app.manawg.com/wg/${secret}?code=${secret}`,
			$pathname: `/wg/${secret}`,
			$referrer: secret,
			title: secret,
			$initial_current_url: secret,
			$prev_pageview_pathname: secret,
			$set: { email: secret },
			$set_once: { name: secret },
			nested: { content: secret },
		},
	});
	assert.ok(cleaned.timestamp instanceof Date);
	assert.deepEqual(JSON.parse(JSON.stringify(cleaned)), {
		uuid,
		event,
		timestamp: timestamp.toISOString(),
		properties: {
			token: env.NEXT_PUBLIC_POSTHOG_KEY,
			distinct_id: '$posthog_cookieless',
			$cookieless_mode: true,
			$process_person_profile: false,
			$host: 'app.manawg.com',
			$pathname: '/wg/[code]/expenses',
			$raw_user_agent: 'ManaWG-privacy-check',
			...(event === 'invite_join_failed' ? { code: 'other' } : {}),
			...(event in SHARE_METHODS ? { method: 'copy' } : {}),
		},
	});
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
	const cleaned = config.before_send({
		uuid,
		event: 'invite_join_failed',
		timestamp,
		properties: { code, email: secret, name: secret },
	});
	assert.equal(cleaned.properties.code, expected, String(code));
	assert.deepEqual(Object.keys(cleaned.properties).sort(), [
		'$cookieless_mode',
		'$host',
		'$pathname',
		'$process_person_profile',
		'$raw_user_agent',
		'code',
		'distinct_id',
		'token',
	]);
}
// The share method is one of the event's own words; anything else counts as a copy.
for (const [event, methods] of Object.entries(SHARE_METHODS)) {
	for (const method of ['share', 'copy', 'whatsapp', 'email', secret, undefined]) {
		const cleaned = config.before_send({
			uuid,
			event,
			timestamp,
			properties: { method, url: secret },
		});
		const expected = methods.includes(method) ? method : 'copy';
		assert.equal(cleaned.properties.method, expected, `${event} ${method}`);
		assert.equal('url' in cleaned.properties, false);
	}
}
for (const event of PRODUCT_EVENTS.filter((name) => !(name in SHARE_METHODS))) {
	assert.equal(
		'method' in
			config.before_send({ uuid, event, timestamp, properties: { method: 'share' } }).properties,
		false,
		event,
	);
}
// No other event takes the code along.
assert.equal(
	'code' in
		config.before_send({ uuid, event: 'signup_submitted', timestamp, properties: { code: 'x' } })
			.properties,
	false,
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
	const run = await initialize(env, false, false, { pathname });
	const cleaned = run.calls[0].config.before_send({
		uuid,
		event: '$pageview',
		timestamp,
		properties: {},
	});
	assert.equal(cleaned.properties.$pathname, expected, pathname);
}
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
	assert.equal(config.before_send({ uuid, event, timestamp, properties: {} }), null);
}
assert.equal(
	config.before_send({ uuid: secret, event: 'wg_created', timestamp, properties: {} }),
	null,
);
assert.equal(
	config.before_send({ uuid, event: 'wg_created', timestamp: secret, properties: {} }),
	null,
);
assert.equal(
	config.before_send({ uuid, event: 'wg_created', timestamp: new Date('invalid'), properties: {} }),
	null,
);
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
	assert.deepEqual(await initialize(invalidEnv), { calls: [], imports: 0 });
}
// Preview deployments and local builds stay out of the production numbers.
assert.deepEqual(await initialize({ ...env, NEXT_PUBLIC_SENTRY_ENVIRONMENT: 'preview' }), {
	calls: [],
	imports: 0,
});
// Automated browsers (smoke runs, QA, Lighthouse) are not visitors.
assert.deepEqual(await initialize(env, false, false, {}, true), { calls: [], imports: 0 });
for (const hostname of ['localhost', '127.0.0.1', '[::1]']) {
	assert.deepEqual(await initialize(env, false, false, { hostname }), { calls: [], imports: 0 });
}
assert.equal((await initialize(env, true)).calls.length, 0);
assert.equal((await initialize(env, false, true)).calls.length, 0);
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

// Minimal analytics contract: only $pageview (autocaptured via
// capture_pageview, never an explicit capture call) plus the permitted
// activation and funnel captures may exist in product source.
// Scan every product-source capture call so dead events fail closed here
// even though runtime before_send already drops them. The number is how many
// call sites an event may have: the sign-in steps are sent from the client
// calls (core/auth/client.ts) and, for the server-side /auth/callback, once
// from FunnelBeacon; every other event has exactly one site.
const ALLOWED_CAPTURE_EVENTS = new Map(PRODUCT_EVENTS.map((event) => [event, 1]));
ALLOWED_CAPTURE_EVENTS.set('signup_confirmed', 2);
ALLOWED_CAPTURE_EVENTS.set('login_completed', 2);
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
