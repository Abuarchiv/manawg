import assert from 'node:assert/strict';
import { beforeEach, mock, test } from 'node:test';

const captured: unknown[] = [];
let answer: { ok: boolean; status: number; error?: string; data?: unknown };

mock.module('@/shared/lib/analytics', {
	defaultExport: { capture: (...event: unknown[]) => captured.push(event) },
});
mock.module('@/core/infra/api-client', {
	namedExports: { apiFetch: async () => answer, anySignal: () => undefined },
});
mock.module('@/core/notifications/push-subscribe', {
	namedExports: { retireWebPushEndpoint: async () => undefined },
});
mock.module('@/core/offline/offline-images', {
	namedExports: { clearPendingImages: async () => undefined },
});

const { requestEmailChange, requestEmailCode, startSocialLogin, verifyEmailCode } = await import(
	'./client'
);

beforeEach(() => {
	captured.length = 0;
});

test('a refused code is counted with its step and code, never with what was typed', async () => {
	answer = { ok: false, status: 403, error: 'otp_expired' };
	await assert.rejects(verifyEmailCode('anna@example.test', '12345678', { invited: false }));
	assert.deepEqual(captured, [['auth_failed', { step: 'code_verify', code: 'otp_expired' }]]);
});

test('a sign-up without a connection is a failure and no submission', async () => {
	answer = { ok: false, status: 0, error: 'anything' };
	await assert.rejects(requestEmailCode('anna@example.test', 'Anna'));
	assert.deepEqual(captured, [['auth_failed', { step: 'code_request', code: 'network_error' }]]);
});

test('Google counts the tap, then the failure', async () => {
	answer = { ok: false, status: 503, error: 'auth_unavailable' };
	await assert.rejects(startSocialLogin('google', '/'));
	assert.deepEqual(captured, [
		['google_started'],
		['auth_failed', { step: 'google', code: 'auth_unavailable' }],
	]);
});

test('a failed account setting is not a failed sign-in', async () => {
	answer = { ok: false, status: 429, error: 'rate_limited' };
	await assert.rejects(requestEmailChange('anna@example.test', '/'));
	assert.deepEqual(captured, []);
});
