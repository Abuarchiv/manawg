import assert from 'node:assert/strict';
import { mock, test } from 'node:test';
import { withEnv } from '../../../tests/support/env';

const pushSubscriptions = { __table: 'push_subscriptions' };
const wgMembers = { __table: 'wg_members' };
let memberRows: unknown[] = [];
let subscriptionRows: unknown[] = [];
let deletedSubscriptions = 0;

mock.module('@/core/db', {
	namedExports: {
		pushSubscriptions,
		wgMembers,
		wgs: { __table: 'wgs' },
		db: {
			select: () => ({
				from: (table: unknown) => {
					const query = {
						innerJoin: () => query,
						where: async () => (table === wgMembers ? memberRows : subscriptionRows),
					};
					return query;
				},
			}),
			delete: () => ({
				where: async () => {
					deletedSubscriptions += 1;
				},
			}),
		},
	},
});
let sendNotification: (sub: { endpoint: string }) => Promise<unknown> = async () => ({
	statusCode: 201,
});
mock.module('web-push', {
	namedExports: {
		setVapidDetails: () => {},
		sendNotification: (sub: { endpoint: string }) => sendNotification(sub),
	},
});

const { dispatchNotification, NoPushSubscriptionError } = await import('./notification-dispatch');

const input = {
	wg: { id: 'wg-1', name: 'WG', shareCode: 'ABC' },
	event: 'notification.test' as const,
	payload: {},
	targetMemberIds: ['member-1'],
	bypassPreferences: true,
};

function member(pushOptIn: boolean) {
	return {
		id: 'member-1',
		deactivatedAt: null,
		pushOptIn,
		quietStartHour: null,
		quietEndHour: null,
	};
}

const VAPID_KEYS = { NEXT_PUBLIC_VAPID_PUBLIC_KEY: 'public', VAPID_PRIVATE_KEY: 'private' };
const VAPID_ENV = { ...VAPID_KEYS, VAPID_SUBJECT: 'mailto:ops@example.test' };

test('test push without a live subscription is a typed error, not a server failure', async () => {
	await withEnv(VAPID_ENV, async () => {
		for (const pushOptIn of [true, false]) {
			memberRows = [member(pushOptIn)];
			await assert.rejects(dispatchNotification(input), NoPushSubscriptionError);
		}
	});
});

test('test push without VAPID keys stays a server-side delivery failure', async () => {
	memberRows = [member(true)];
	await withEnv({ NEXT_PUBLIC_VAPID_PUBLIC_KEY: undefined, VAPID_PRIVATE_KEY: undefined }, () =>
		assert.rejects(dispatchNotification(input), (err: unknown) => {
			assert.ok(!(err instanceof NoPushSubscriptionError));
			assert.equal((err as Error).message, 'notification_delivery_failed');
			return true;
		}),
	);
});

test('an urgent push reaches a member in quiet hours, a normal one does not', async () => {
	const hour = Number(
		new Intl.DateTimeFormat('en-GB', {
			hour: 'numeric',
			hourCycle: 'h23',
			timeZone: 'Europe/Berlin',
		}).format(new Date()),
	);
	memberRows = [
		{
			...member(true),
			notifyEvents: true,
			quietStartHour: hour,
			quietEndHour: (hour + 1) % 24,
		},
	];
	subscriptionRows = [
		{
			id: 'sub-1',
			endpoint: 'https://push.test',
			p256dh: 'p',
			authKey: 'a',
			createdAt: new Date(0),
		},
	];
	const change = {
		wg: input.wg,
		event: 'event.cancelled' as const,
		payload: { title: 'Plenum', startsAt: new Date().toISOString(), allDay: false },
	};
	try {
		await withEnv(VAPID_ENV, async () => {
			assert.equal((await dispatchNotification(change)).sent, 0);
			assert.equal((await dispatchNotification({ ...change, urgent: true })).sent, 1);
		});
	} finally {
		subscriptionRows = [];
	}
});

test('a join push skips the joiner and honours the announcements opt-out', async () => {
	const base = { ...member(true), notifyAnnouncements: true };
	memberRows = [
		{ ...base, id: 'joiner' },
		{ ...base, id: 'inviter' },
		{ ...base, id: 'muted', notifyAnnouncements: false },
	];
	subscriptionRows = [
		{
			id: 'sub-1',
			endpoint: 'https://push.test',
			p256dh: 'p',
			authKey: 'a',
			createdAt: new Date(0),
		},
	];
	try {
		await withEnv(VAPID_ENV, async () => {
			const result = await dispatchNotification({
				wg: input.wg,
				event: 'member.joined',
				payload: { actorName: 'Mina' },
				excludeMemberId: 'joiner',
			});
			assert.equal(result.sent, 1);
		});
	} finally {
		subscriptionRows = [];
	}
});

test('without VAPID_SUBJECT push is skipped outside production and refused in production', async () => {
	memberRows = [{ ...member(true), notifyEvents: true }];
	subscriptionRows = [
		{
			id: 'sub-1',
			endpoint: 'https://push.test',
			p256dh: 'p',
			authKey: 'a',
			createdAt: new Date(0),
		},
	];
	const change = {
		wg: input.wg,
		event: 'event.cancelled' as const,
		payload: { title: 'Plenum', startsAt: new Date().toISOString(), allDay: false },
		urgent: true,
	};
	try {
		await withEnv({ ...VAPID_KEYS, VAPID_SUBJECT: undefined, NODE_ENV: 'test' }, async () => {
			assert.equal((await dispatchNotification(change)).sent, 0);
		});
		await withEnv({ ...VAPID_KEYS, VAPID_SUBJECT: ' ', NODE_ENV: 'production' }, async () => {
			const { sent, failures } = await dispatchNotification(change);
			assert.equal(sent, 0);
			assert.match(String(failures[0]), /VAPID_SUBJECT must be configured/);
		});
	} finally {
		subscriptionRows = [];
	}
});

test('a 410 is retried before the subscription is removed, and never for a new one', async () => {
	memberRows = [{ ...member(true), notifyEvents: true }];
	const minutesAgo = (minutes: number) => new Date(Date.now() - minutes * 60_000);
	const cases = [
		{ createdAt: minutesAgo(60), answers: [410, 201], sent: 1, deleted: 0 },
		{ createdAt: minutesAgo(60), answers: [410, 410], sent: 0, deleted: 1 },
		{ createdAt: minutesAgo(0), answers: [410, 410, 201], sent: 1, deleted: 0 },
	];
	try {
		for (const { createdAt, answers, sent, deleted } of cases) {
			subscriptionRows = [
				{ id: 'sub-1', endpoint: 'https://push.test', p256dh: 'p', authKey: 'a', createdAt },
			];
			sendNotification = async () => {
				const statusCode = answers.shift();
				if (statusCode === 410) throw Object.assign(new Error('gone'), { statusCode });
				return { statusCode };
			};
			deletedSubscriptions = 0;
			await withEnv(VAPID_ENV, async () => {
				const result = await dispatchNotification({
					wg: input.wg,
					event: 'event.cancelled' as const,
					payload: { title: 'Plenum', startsAt: new Date().toISOString(), allDay: false },
					urgent: true,
				});
				assert.equal(result.sent, sent);
			});
			assert.equal(deletedSubscriptions, deleted);
		}
	} finally {
		subscriptionRows = [];
		sendNotification = async () => ({ statusCode: 201 });
	}
});

test('a subscription of a replaced server key goes once the same push service took another one', async () => {
	memberRows = [{ ...member(true), notifyEvents: true }];
	const old = 'https://apple.test/old';
	const mismatch = { statusCode: 400, body: '{"reason":"VapidPkHashMismatch"}' };
	const cases = [
		{ error: mismatch, other: 'https://apple.test/new', deleted: 1 },
		{ error: { statusCode: 403 }, other: 'https://apple.test/new', deleted: 1 },
		// The key may be fine at one service and set up wrongly for the other.
		{ error: mismatch, other: 'https://google.test/new', deleted: 0 },
		{ error: { statusCode: 400 }, other: 'https://apple.test/new', deleted: 0 },
		// A wrong key on the server must not cost every device its subscription.
		{ error: mismatch, other: old, deleted: 0 },
	];
	const logged = mock.method(console, 'error', () => {});
	try {
		for (const { error, other, deleted } of cases) {
			subscriptionRows = [old, other].map((endpoint, index) => ({
				id: `sub-${index}`,
				endpoint,
				p256dh: 'p',
				authKey: 'a',
				createdAt: new Date(0),
			}));
			sendNotification = async ({ endpoint }) => {
				if (endpoint === old) throw Object.assign(new Error('refused'), error);
				return { statusCode: 201 };
			};
			deletedSubscriptions = 0;
			logged.mock.resetCalls();
			await withEnv(VAPID_ENV, () =>
				dispatchNotification({
					wg: input.wg,
					event: 'event.cancelled' as const,
					payload: { title: 'Plenum', startsAt: new Date().toISOString(), allDay: false },
					urgent: true,
				}),
			);
			assert.equal(deletedSubscriptions, deleted);
			assert.equal(logged.mock.callCount() === 0, deleted === 1);
		}
	} finally {
		logged.mock.restore();
		subscriptionRows = [];
		sendNotification = async () => ({ statusCode: 201 });
	}
});

test('a rejected push logs the push service status', async () => {
	memberRows = [{ ...member(true), notifyEvents: true }];
	subscriptionRows = [
		{
			id: 'sub-1',
			endpoint: 'https://push.test',
			p256dh: 'p',
			authKey: 'a',
			createdAt: new Date(0),
		},
	];
	sendNotification = async () => {
		throw Object.assign(new Error('forbidden'), { statusCode: 403 });
	};
	const logged = mock.method(console, 'error', () => {});
	try {
		await withEnv(VAPID_ENV, async () => {
			const { sent, failures } = await dispatchNotification({
				wg: input.wg,
				event: 'event.cancelled',
				payload: { title: 'Plenum', startsAt: new Date().toISOString(), allDay: false },
				urgent: true,
			});
			assert.equal(sent, 0);
			assert.equal(failures.length, 1);
		});
		assert.ok(logged.mock.calls.some((call) => String(call.arguments[0]).includes('status:403')));
	} finally {
		logged.mock.restore();
		sendNotification = async () => ({ statusCode: 201 });
		subscriptionRows = [];
	}
});

test('a rejected push without a status code logs none', async () => {
	memberRows = [{ ...member(true), notifyEvents: true }];
	subscriptionRows = [
		{
			id: 'sub-1',
			endpoint: 'https://push.test',
			p256dh: 'p',
			authKey: 'a',
			createdAt: new Date(0),
		},
	];
	sendNotification = async () => {
		throw new Error('socket hang up');
	};
	const logged = mock.method(console, 'error', () => {});
	try {
		await withEnv(VAPID_ENV, async () => {
			const { sent, failures } = await dispatchNotification({
				wg: input.wg,
				event: 'event.cancelled',
				payload: { title: 'Plenum', startsAt: new Date().toISOString(), allDay: false },
				urgent: true,
			});
			assert.equal(sent, 0);
			assert.equal(failures.length, 1);
		});
		assert.ok(logged.mock.calls.some((call) => String(call.arguments[0]).includes('status:none')));
	} finally {
		logged.mock.restore();
		sendNotification = async () => ({ statusCode: 201 });
		subscriptionRows = [];
	}
});
