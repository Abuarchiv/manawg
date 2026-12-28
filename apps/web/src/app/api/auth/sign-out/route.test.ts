import assert from 'node:assert/strict';
import { beforeEach, mock, test } from 'node:test';
import { AuthRetryableFetchError } from '@supabase/supabase-js';
import { call, installAuthRouteMocks, kit } from '../../../../../tests/support/auth-route-kit';

installAuthRouteMocks();
const removed: unknown[][] = [];
let databaseDown = false;
mock.module('@/core/db/account-devices', {
	namedExports: {
		removeAccountDevices: async (...args: unknown[]) => {
			if (databaseDown) throw new Error('down');
			removed.push(args);
		},
	},
});
const { POST } = await import('./route');

beforeEach(() => {
	removed.length = 0;
	databaseDown = false;
	kit.auth.getClaims = async () => ({ data: { claims: { sub: 'user-1' } }, error: null });
});

const cookie =
	'sb-proj-auth-token.0=a; sb-proj-auth-token.1=b; sb-proj-auth-token-code-verifier=v; manawg_signed_in=1; other=keep';

test('signs out locally and clears every Supabase cookie and the hint', async () => {
	let scope: unknown;
	kit.auth.signOut = async (args) => {
		scope = args;
		return { error: null };
	};
	const res = await call(POST, '/api/auth/sign-out', {}, { cookie });
	assert.deepEqual(res.json, { ok: true });
	assert.deepEqual(scope, { scope: 'local' });
	const cleared = res.response.headers.getSetCookie();
	for (const name of [
		'sb-proj-auth-token.0',
		'sb-proj-auth-token.1',
		'sb-proj-auth-token-code-verifier',
		'manawg_signed_in',
	]) {
		assert.ok(
			cleared.some((c) => c.startsWith(`${name}=;`) && /Max-Age=0/i.test(c)),
			`${name} must be cleared`,
		);
	}
	assert.ok(!cleared.some((c) => c.startsWith('other=')));
});

test('keeps the session when Supabase cannot be reached', async () => {
	kit.auth.signOut = async () => ({ error: new AuthRetryableFetchError('fetch failed', 0) });
	const res = await call(POST, '/api/auth/sign-out', { everywhere: true }, { cookie });
	assert.equal(res.status, 503);
	assert.equal(res.response.headers.getSetCookie().length, 0);
	assert.deepEqual(removed, [], 'still signed in, so push stays');
});

test('signs out every device when asked', async () => {
	let scope: unknown;
	kit.auth.signOut = async (args) => {
		scope = args;
		return { error: null };
	};
	const res = await call(POST, '/api/auth/sign-out', { everywhere: true }, { cookie });
	assert.deepEqual(res.json, { ok: true });
	assert.deepEqual(scope, { scope: 'global' });
});

test('sign-out stops push on this device, everywhere on all of them, else on none', async () => {
	kit.auth.signOut = async () => ({ error: null });
	const signOut = (body: object) => call(POST, '/api/auth/sign-out', body, { cookie });
	assert.equal((await signOut({})).status, 200);
	assert.deepEqual(removed, []);
	assert.equal((await signOut({ pushEndpoint: 'token-1' })).status, 200);
	assert.equal((await signOut({ pushEndpoint: 'token-1', everywhere: true })).status, 200);
	assert.deepEqual(removed, [
		['user-1', 'token-1'],
		['user-1', undefined],
	]);
	// Without a session nobody can prove whose device it is, but signing out still works.
	kit.auth.getClaims = async () => ({ data: null, error: null });
	const res = await signOut({ pushEndpoint: 'token-1' });
	assert.equal(res.status, 200);
	assert.deepEqual(res.json, { ok: true, pushRemoved: false }, 'the app silences the phone itself');
	assert.deepEqual((await signOut({})).json, { ok: true });
	assert.equal(removed.length, 2);
});

test('a broken database does not keep the sessions alive', async () => {
	databaseDown = true;
	let scope: unknown;
	kit.auth.signOut = async (args) => {
		scope = args;
		return { error: null };
	};
	const res = await call(POST, '/api/auth/sign-out', { everywhere: true }, { cookie });
	assert.equal(res.status, 200);
	assert.deepEqual(res.json, { ok: true, pushRemoved: false });
	assert.deepEqual(scope, { scope: 'global' });
	assert.ok(res.response.headers.getSetCookie().length > 0);
});
