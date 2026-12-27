import assert from 'node:assert/strict';
import { mock, test } from 'node:test';
import { TransactionAbort } from '@/core/db/transaction-abort';

const key = '11111111-1111-4111-8111-111111111111';
const wgId = '22222222-2222-4222-8222-222222222222';
const memberId = '33333333-3333-4333-8333-333333333333';

const state = {
	activeMember: true,
	replay: false,
	updates: [] as Record<string, unknown>[],
	audits: [] as Record<string, unknown>[],
	subscriptions: [] as Record<string, unknown>[],
	unsubscribed: [] as string[],
};

mock.module('@/core/audit', {
	namedExports: {
		recordAuditEvent: async (event: Record<string, unknown>) => state.audits.push(event),
	},
});
mock.module('@/core/db', { namedExports: { db: {}, wgMembers: {} } });
mock.module('@/core/db/account-deletion', {
	namedExports: {
		lockActiveAccountMember: async () => (state.activeMember ? { id: memberId } : null),
	},
});
mock.module('@/core/db/transaction', {
	namedExports: {
		TransactionAbort,
		withTransaction: async (work: (tx: unknown) => Promise<unknown>) => work({}),
	},
});
mock.module('@/core/db/idempotent-write', {
	namedExports: {
		responseCodec: () => ({}),
		rejectWrite: (response: { status: number }) => ({
			status: response.status,
			body: null,
			context: { rejected: response },
		}),
		withIdempotentWrite: async (
			options: { beforeReplay?: () => Promise<unknown> },
			write: (tx: unknown) => Promise<{ status: number; body: unknown; context?: unknown }>,
		) => {
			if (state.replay) {
				const blocked = await options.beforeReplay?.();
				if (blocked) return { kind: 'stopped', response: blocked };
				return { kind: 'replayed', status: 200, body: { ok: true } };
			}
			const outcome = await write({});
			return { kind: 'written', ...outcome };
		},
	},
});
mock.module('@/core/guards/require-wg-member', {
	namedExports: {
		requireWgMember: async () => ({
			ok: true,
			wg: { id: wgId, name: 'WG', shareCode: 'MTE8PZAT' },
			member: { memberId, name: 'Member' },
			authUserId: 'auth-1',
		}),
	},
});
mock.module('@/core/idempotency-store', {
	namedExports: { readIdempotencyKey: () => key },
});
mock.module('@/core/infra/observability', {
	namedExports: { captureException: () => undefined, logApiError: () => undefined },
});
mock.module('@/core/notifications/notification-dispatch', {
	namedExports: { dispatchNotification: async () => undefined, NoPushSubscriptionError: Error },
});
mock.module('@/core/rate-limit', {
	namedExports: {
		notifTestLimiter: {},
		wgWriteLimiter: {},
		checkRateLimit: async () => ({ success: true }),
	},
});
mock.module('./notification-writes', {
	namedExports: {
		subscribePush: async (_tx: unknown, _writer: unknown, sub: Record<string, unknown>) => {
			state.subscriptions.push(sub);
			return { name: 'Member' };
		},
		unsubscribePush: async (_tx: unknown, _writer: unknown, endpoint: string) => {
			state.unsubscribed.push(endpoint);
			return { name: 'Member', pushOptIn: false, endpointInUse: false };
		},
		updateNotificationSettings: async (
			_tx: unknown,
			_writer: unknown,
			update: Record<string, unknown>,
		) => {
			state.updates.push(update);
			return { name: 'Member', changed: Object.keys(update) };
		},
	},
});

const { PATCH, POST } = await import('./route');

function reset() {
	state.activeMember = true;
	state.replay = false;
	state.updates = [];
	state.audits = [];
	state.subscriptions = [];
	state.unsubscribed = [];
}

const patch = (body: unknown) => send(PATCH, 'PATCH', body);
const post = (body: unknown) => send(POST, 'POST', body);

function send(handler: typeof PATCH, method: string, body: unknown) {
	return handler(
		new Request('https://example.invalid', {
			method,
			headers: { 'Idempotency-Key': key, 'Content-Type': 'application/json' },
			body: JSON.stringify(body),
		}) as never,
		{ params: Promise.resolve({ code: 'MTE8PZAT' }) } as never,
	);
}

test('quiet hours outside 0-23 or not whole hours are answered with quiet_hours_invalid', async () => {
	reset();
	for (const body of [
		{ quietStartHour: 24 },
		{ quietEndHour: -1 },
		{ quietStartHour: 1.5 },
		{ quietEndHour: 99 },
		{ quietEndHour: 6.5 },
	]) {
		const response = await patch(body);
		assert.equal(response.status, 400, JSON.stringify(body));
		assert.deepEqual(await response.json(), { error: 'quiet_hours_invalid' });
		assert.deepEqual(state.updates, []);
	}
});

test('quiet hours within 0-23 and null are passed on together with the toggles', async () => {
	reset();
	const response = await patch({ quietStartHour: 22, quietEndHour: 7, notifyChat: false });
	assert.equal(response.status, 200);
	assert.deepEqual(state.updates, [
		{ notifyChat: false, notifyChatMentionsOnly: false, quietStartHour: 22, quietEndHour: 7 },
	]);
	reset();
	await patch({ quietStartHour: 0, quietEndHour: null });
	assert.deepEqual(state.updates, [{ quietStartHour: 0, quietEndHour: null }]);
});

test('the chat level and chore lead time are stored as columns; invalid values are refused', async () => {
	reset();
	const response = await patch({ notifyChatLevel: 'mentions', choreReminderLeadDays: 1 });
	assert.equal(response.status, 200);
	assert.deepEqual(state.updates, [
		{ notifyChat: true, notifyChatMentionsOnly: true, choreReminderLeadDays: 1 },
	]);
	reset();
	await patch({ notifyChatLevel: 'off' });
	assert.deepEqual(state.updates, [{ notifyChat: false, notifyChatMentionsOnly: false }]);
	// The level wins over the legacy switch when both are sent.
	reset();
	await patch({ notifyChat: false, notifyChatLevel: 'all' });
	assert.deepEqual(state.updates, [{ notifyChat: true, notifyChatMentionsOnly: false }]);
	// The legacy boolean keeps its meaning: true is all messages and clears a stored "mentions" level.
	reset();
	await patch({ notifyChat: true });
	assert.deepEqual(state.updates, [{ notifyChat: true, notifyChatMentionsOnly: false }]);
	for (const body of [{ notifyChatLevel: 'everything' }, { choreReminderLeadDays: 2 }]) {
		reset();
		assert.equal((await patch(body)).status, 400, JSON.stringify(body));
		assert.deepEqual(state.updates, []);
	}
});

test('a replayed save from a moved-out member is refused instead of answered from the cache', async () => {
	reset();
	state.activeMember = false;
	state.replay = true;
	const response = await patch({ notifyChat: false });
	assert.equal(response.status, 401);
	assert.deepEqual(await response.json(), {
		error: 'member_deactivated',
		code: 'member_deactivated',
	});
	assert.deepEqual(state.updates, []);
});

test('push_subscribe takes a browser or a device token, each with its own rules', async () => {
	reset();
	const browser = {
		endpoint: 'https://fcm.googleapis.com/fcm/send/abc',
		p256dh: 'p'.repeat(87),
		authKey: 'a'.repeat(22),
	};
	const apns = { transport: 'apns', endpoint: 'ab'.repeat(32) };
	const fcm = { transport: 'fcm', endpoint: `${'x'.repeat(22)}:APA91b${'y'.repeat(130)}` };
	for (const body of [browser, { ...browser, transport: 'web' }, apns, fcm]) {
		assert.equal((await post({ action: 'push_subscribe', ...body })).status, 200);
	}
	assert.deepEqual(state.subscriptions, [
		{ transport: 'web', ...browser, userAgent: null },
		{ transport: 'web', ...browser, userAgent: null },
		{ ...apns, userAgent: null },
		{ ...fcm, userAgent: null },
	]);
	for (const body of [
		{ endpoint: browser.endpoint },
		{ ...browser, endpoint: apns.endpoint },
		{ ...browser, endpoint: 'https://169.254.169.254/latest' },
		{ ...apns, endpoint: browser.endpoint },
		{ ...apns, endpoint: `${apns.endpoint}/../x` },
		{ ...fcm, endpoint: 'short' },
	]) {
		const response = await post({ action: 'push_subscribe', ...body });
		assert.equal(response.status, 400, JSON.stringify(body));
		assert.deepEqual(await response.json(), { error: 'push_subscription_invalid' });
	}
	assert.equal((await post({ action: 'push_subscribe', ...apns, transport: 'sms' })).status, 400);
	assert.equal(state.subscriptions.length, 4);

	for (const { endpoint } of [browser, apns, fcm]) {
		assert.equal((await post({ action: 'push_unsubscribe', endpoint })).status, 200);
	}
	assert.equal((await post({ action: 'push_unsubscribe', endpoint: 'nope' })).status, 400);
	assert.deepEqual(state.unsubscribed, [browser.endpoint, apns.endpoint, fcm.endpoint]);
});
