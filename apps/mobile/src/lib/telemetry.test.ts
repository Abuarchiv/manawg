import assert from 'node:assert/strict';
import test from 'node:test';
import {
	describeError,
	envelopeUrl,
	errorReason,
	funnelStep,
	reportError,
	routeTemplate,
	stackFrames,
	startTelemetry,
	trackInviteOpened,
	trackScreen,
	trackWrite,
} from '~/lib/telemetry';

/** What every event says about the app and the device; the others belong to one event. */
const isContext = (name: string) => !['$pathname', 'feature', 'action'].includes(name);

test('a screen is named by its route, never by a value', () => {
	assert.equal(routeTemplate(['(tabs)']), '/');
	assert.equal(routeTemplate(['(tabs)', 'chores']), '/chores');
	assert.equal(routeTemplate(['invite', '[token]']), '/invite/[token]');
	assert.equal(routeTemplate(['invite', 'Ab_secret']), '/[other]');
});

test('an error keeps type, reason and frames, never its message or a path', () => {
	const error = new TypeError('Network request failed for mina@example.org');
	error.stack = `TypeError: ${error.message}
    at send (address at /var/containers/Bundle/Application/1F2E/ManaWG.app/main.jsbundle:1:200)
    at anonymous (index.android.bundle:1:90)
    at apply (native)`;
	assert.deepEqual(describeError(error), {
		type: 'TypeError',
		reason: 'network',
		frames: [
			{ function: 'anonymous', filename: 'app:///index.android.bundle', lineno: 1, colno: 90 },
			{ function: 'send', filename: 'app:///main.jsbundle', lineno: 1, colno: 201 },
		],
	});
	assert.deepEqual(describeError('Mina owes 5'), { type: 'Error', reason: undefined, frames: [] });
	assert.deepEqual(stackFrames('Error: a\n at b:1:1', 'a\n at b:1:1'), []);
	assert.equal(errorReason('Minified React error #418; visit'), 'react-418');
});

test('a DSN gives the envelope address', () => {
	assert.equal(
		envelopeUrl('https://abc@o1.ingest.de.sentry.io/42'),
		'https://o1.ingest.de.sentry.io/api/42/envelope/?sentry_version=7&sentry_key=abc',
	);
	assert.equal(envelopeUrl(''), null);
});

test('what leaves the phone carries no address, message or repeated write', async (t) => {
	const sent: { url: string; body: string }[] = [];
	let answer = () => {};
	t.mock.method(globalThis, 'fetch', (url: string, init: { body: string }) => {
		sent.push({ url, body: init.body });
		return new Promise<void>((resolve) => {
			answer = resolve;
		});
	});
	process.env.EXPO_PUBLIC_POSTHOG_KEY = 'phc_test';
	process.env.EXPO_PUBLIC_SENTRY_DSN = 'https://abc@o1.ingest.de.sentry.io/42';
	startTelemetry({
		platform: 'android',
		tablet: false,
		locale: 'de',
		appVersion: '1.2.3',
		build: '7',
		apiUrl: 'https://app.example.org',
		randomUUID: () => '00000000-0000-4000-8000-000000000000',
	});

	trackWrite('POST', '/api/wg/ABC123/expenses', {}, { duplicate: true });
	assert.equal(sent.length, 0);
	trackWrite('POST', '/api/wg/ABC123/expenses', { title: 'Milk' }, {});
	assert.doesNotMatch(sent[0]?.body ?? '', /ABC123|Milk/);
	const { event: name, properties } = JSON.parse(sent[0]?.body ?? '');
	assert.deepEqual(
		[name, properties.feature, properties.action],
		['feature_used', 'expenses', 'create'],
	);
	trackWrite('PATCH', '/api/wg/ABC123/shopping/s-1', { bought: true });
	assert.match(sent[1]?.body ?? '', /"feature":"shopping","action":"complete"/);
	trackWrite('POST', '/api/wg/ABC123/chat/read', {});
	assert.equal(sent.length, 2);

	trackScreen(['invite', '[token]']);
	trackInviteOpened();
	const opened = JSON.parse(sent.splice(2)[1]?.body ?? '');
	const { $pathname, ...rest } = opened.properties;
	assert.deepEqual([opened.event, $pathname], ['invite_opened', '/invite/[token]']);
	assert.deepEqual(Object.keys(rest), Object.keys(properties).filter(isContext));

	const error = new Error('Mina owes 5');
	const first = reportError(error, true);
	assert.equal(
		reportError(error, true),
		first,
		'a repeated fatal error waits for the first report',
	);
	assert.equal(sent.length, 3);
	const [header, , event] = (sent[2]?.body ?? '').split('\n').map((line) => JSON.parse(line));
	assert.equal(header.sdk.settings.infer_ip, 'never');
	assert.equal(event.sdk.settings.infer_ip, 'never');
	assert.deepEqual(event.user, { geo: {} }, 'no city derived from the address');
	assert.doesNotMatch(sent[2]?.body ?? '', /Mina/);
	answer();
	await first;
});

test('the steps to an account and a flat are named as in the web app', () => {
	const step = (path: string, body?: unknown, answer?: unknown) =>
		funnelStep('POST', path, body, answer);
	const email = 'mina@example.org';
	assert.equal(step('/api/auth/code-request', { email, name: 'Mina' }), 'signup_submitted');
	assert.equal(step('/api/auth/code-request', { email }), null);
	assert.equal(step('/api/auth/code-verify', { email, name: 'Mina' }), 'signup_confirmed');
	assert.equal(
		step('/api/auth/code-verify', { email }, { passwordPending: true }),
		'signup_confirmed',
	);
	assert.equal(step('/api/auth/code-verify', { email }, {}), 'login_completed');
	assert.equal(step('/api/auth/sign-in', { email }), 'login_completed');
	assert.equal(step('/api/auth/sign-in', { email }, { sessionEstablished: false }), null);
	assert.equal(step('/api/auth/sign-out'), null);
	assert.equal(step('/api/wg', { name: 'Flat' }), 'wg_created');
	assert.equal(step('/api/wg/ABC123/members', { name: 'Mina', inviteToken: 't' }), 'wg_joined');
	assert.equal(step('/api/wg/ABC123/expenses', { name: 'Mina' }), null);
	assert.equal(funnelStep('GET', '/api/wg'), null);
});
