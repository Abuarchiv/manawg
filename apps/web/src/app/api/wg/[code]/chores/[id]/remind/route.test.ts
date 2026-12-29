import assert from 'node:assert/strict';
import { mock, test } from 'node:test';

const wgId = '22222222-2222-4222-8222-222222222222';
const actorId = '33333333-3333-4333-8333-333333333333';
const assigneeId = '44444444-4444-4444-8444-444444444444';
const choreId = '55555555-5555-4555-8555-555555555555';
const DAY = 24 * 60 * 60 * 1000;

let isMember = true;
let chore = { title: 'Bad putzen', nextDueAt: new Date(), assignedMemberId: assigneeId };
let assignee: Record<string, unknown> = {};
let absences: { memberId: string; startDate: Date; endDate: Date }[] = [];
let dispatched: { targetMemberIds: string[]; event: string }[] = [];
let delivery: { sent: number; warning: string | null } = { sent: 1, warning: null };
const claimed = new Set<string>();

const chores = { name: 'chores' };
const wgMembers = { name: 'members' };
const memberAbsences = { name: 'absences' };
const db = {
	select: () => ({
		from: (table: unknown) => ({
			where: () => {
				const rows = table === chores ? [chore] : table === wgMembers ? [assignee] : [...absences];
				return Object.assign(Promise.resolve(rows), { limit: async () => rows });
			},
		}),
	}),
	delete: () => ({ where: async () => claimed.clear() }),
};

mock.module('drizzle-orm', {
	namedExports: { and: (...parts: unknown[]) => parts, eq: (a: unknown, b: unknown) => [a, b] },
});
mock.module('@/core/db', {
	namedExports: { chores, db, idempotencyResponses: {}, memberAbsences, wgMembers },
});
mock.module('@/core/db/idempotent-write', {
	namedExports: {
		responseCodec: () => ({}),
		// One write per (scope, key); a later call with the same pair replays.
		withIdempotentWrite: async (
			options: {
				scope: string;
				key: string;
				prepare: () => Promise<{ stop: Response } | { input: unknown }>;
			},
			write: (tx: unknown, input: unknown) => Promise<Record<string, unknown>>,
		) => {
			const slot = `${options.scope}:${options.key}`;
			if (claimed.has(slot)) return { kind: 'replayed', status: 200, body: null };
			const prepared = await options.prepare();
			if ('stop' in prepared) return { kind: 'stopped', response: prepared.stop };
			claimed.add(slot);
			return { kind: 'written', ...(await write({}, prepared.input)) };
		},
	},
});
mock.module('@/core/guards/api-auth', {
	namedExports: { UUID_PATTERN: /^[0-9a-f-]{36}$/i },
});
mock.module('@/core/guards/require-wg-member', {
	namedExports: {
		requireWgMember: async () =>
			isMember
				? {
						ok: true,
						wg: { id: wgId, name: 'WG', shareCode: 'MTE8PZAT', timeZone: 'Europe/Berlin' },
						member: { memberId: actorId, name: 'Mina' },
					}
				: {
						ok: false,
						response: Response.json({ error: 'not_a_member' }, { status: 403 }),
					},
	},
});
mock.module('@/core/infra/observability', {
	namedExports: { captureException: () => undefined, logApiError: () => undefined },
});
mock.module('@/core/notifications/notification-dispatch', {
	namedExports: {
		dispatchNotificationSafely: async (input: { targetMemberIds: string[]; event: string }) => {
			dispatched.push(input);
			return delivery;
		},
	},
});
mock.module('@/core/rate-limit', {
	namedExports: { checkRateLimit: async () => ({ success: true }), reminderSendLimiter: {} },
});

const { POST } = await import('./route');

function setup() {
	isMember = true;
	chore = {
		title: 'Bad putzen',
		nextDueAt: new Date(Date.now() - 3 * DAY),
		assignedMemberId: assigneeId,
	};
	assignee = {
		deactivatedAt: null,
		notifyChores: true,
		pushOptIn: true,
		quietStartHour: null,
		quietEndHour: null,
	};
	absences = [];
	dispatched = [];
	delivery = { sent: 1, warning: null };
	claimed.clear();
}

async function remind() {
	const response = await POST(
		new Request('https://example.invalid/x', { method: 'POST' }) as never,
		{ params: Promise.resolve({ code: 'MTE8PZAT', id: choreId }) } as never,
	);
	return { status: response.status, body: await response.json() };
}

test('the person an overdue chore lies with gets one push', async () => {
	setup();
	assert.deepEqual(await remind(), { status: 200, body: { delivered: true, warning: null } });
	assert.equal(dispatched.length, 1);
	assert.equal(dispatched[0]?.event, 'chore.reminder');
	assert.deepEqual(dispatched[0]?.targetMemberIds, [assigneeId]);
});

test('a second reminder on the same day is turned away', async () => {
	setup();
	await remind();
	const second = await remind();
	assert.equal(second.status, 429);
	assert.equal(second.body.error, 'chore_reminder_cooldown');
	assert.equal(dispatched.length, 1);
});

test('the day stays free when the push reached no device, but not after a timeout', async () => {
	setup();
	delivery = { sent: 0, warning: 'notification_delivery_failed' };
	assert.equal((await remind()).body.delivered, false);
	assert.equal(claimed.size, 0);
	delivery = { sent: 0, warning: 'notification_delivery_unknown' };
	await remind();
	assert.equal((await remind()).status, 429);
});

test('someone outside the flat cannot remind', async () => {
	setup();
	isMember = false;
	assert.equal((await remind()).status, 403);
	assert.equal(dispatched.length, 0);
});

test('nobody is reminded of their own chore', async () => {
	setup();
	chore.assignedMemberId = actorId;
	const response = await remind();
	assert.equal(response.status, 400);
	assert.equal(response.body.error, 'own_chore');
	assert.equal(dispatched.length, 0);
});

test('a chore that is not overdue cannot be reminded of, and the day stays free', async () => {
	setup();
	chore.nextDueAt = new Date();
	const response = await remind();
	assert.equal(response.status, 409);
	assert.equal(response.body.error, 'chore_not_overdue');
	assert.equal(claimed.size, 0);
	assert.equal(dispatched.length, 0);
});

test('absence, opt-out, missing push and quiet hours stop the reminder', async () => {
	const cases: [() => void, string][] = [
		[
			() => {
				absences = [
					{
						memberId: assigneeId,
						startDate: new Date(Date.now() - DAY),
						endDate: new Date(Date.now() + DAY),
					},
				];
			},
			'assignee_unavailable',
		],
		[() => Object.assign(assignee, { deactivatedAt: new Date() }), 'assignee_unavailable'],
		[() => Object.assign(assignee, { notifyChores: false }), 'assignee_opted_out'],
		[() => Object.assign(assignee, { pushOptIn: false }), 'assignee_no_push'],
		// Quiet from 0 to 24 covers whatever time the test runs at.
		[
			() => Object.assign(assignee, { quietStartHour: 0, quietEndHour: 24 }),
			'assignee_quiet_hours',
		],
	];
	for (const [change, error] of cases) {
		setup();
		change();
		assert.equal((await remind()).body.error, error);
		assert.equal(claimed.size, 0);
		assert.equal(dispatched.length, 0);
	}
});
