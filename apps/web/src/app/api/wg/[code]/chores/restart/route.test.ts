import assert from 'node:assert/strict';
import { mock, test } from 'node:test';

const choreId = '11111111-1111-4111-8111-111111111111';
const wgId = '22222222-2222-4222-8222-222222222222';
const me = '33333333-3333-4333-8333-333333333333';

const chores = { id: 'id', wgId: 'wg', updatedAt: 'updated_at' };

let chore: {
	id: string;
	title: string;
	intervalDays: number;
	recurrenceType: 'days' | 'months';
	assignedMemberId: string;
	nextDueAt: Date;
};
let writes: Record<string, unknown>[];
let audits: string[];
let limited = false;

const tx = {
	select: () => ({
		from: () => ({ where: () => ({ orderBy: () => ({ for: async () => [chore] }) }) }),
	}),
	update: () => ({
		set: (values: Record<string, unknown>) => ({
			where: () => ({
				returning: async () => {
					writes.push(values);
					chore = { ...chore, nextDueAt: values.nextDueAt as Date };
					return [chore];
				},
			}),
		}),
	}),
};

mock.module('@/core/audit', {
	namedExports: {
		recordAuditEvent: async (event: { eventType: string }) => {
			audits.push(event.eventType);
		},
	},
});
// Only `chores` is there: a completion or any other write would fail the import.
mock.module('@/core/db', { namedExports: { chores, db: {} } });
mock.module('@/core/db/transaction', {
	namedExports: { withTransaction: async (fn: (t: typeof tx) => Promise<unknown>) => fn(tx) },
});
mock.module('@/core/guards/require-wg-member', {
	namedExports: {
		requireWgMember: async () => ({
			ok: true,
			wg: { id: wgId, name: 'WG', shareCode: 'MTE8PZAT', timeZone: 'Europe/Berlin' },
			member: { memberId: me, name: 'Alex' },
		}),
	},
});
mock.module('@/core/infra/observability', {
	namedExports: { captureException: () => undefined, logApiError: () => undefined },
});
mock.module('@/core/rate-limit', {
	namedExports: { checkRateLimit: async () => ({ success: !limited }), wgWriteLimiter: {} },
});
mock.module('drizzle-orm', {
	namedExports: { and: () => null, eq: () => null, inArray: () => null, sql: () => null },
});

const { POST } = await import('./route');

const NOW = Date.parse('2027-03-10T09:00:00Z');
const old = '2027-03-01T11:00:00.000Z';

function setup() {
	writes = [];
	audits = [];
	limited = false;
	chore = {
		id: choreId,
		title: 'Bad',
		intervalDays: 1,
		recurrenceType: 'months',
		assignedMemberId: me,
		nextDueAt: new Date(old),
	};
}

async function restart(nextDueAt: string, expectedNextDueAt = old) {
	const response = await POST(
		new Request('https://example.invalid/x', {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify({ chores: [{ id: choreId, expectedNextDueAt, nextDueAt }] }),
		}) as never,
		{ params: Promise.resolve({ code: 'MTE8PZAT' }) } as never,
	);
	return { status: response.status, body: await response.json() };
}

test('moves an overdue chore once, keeps its assignee and records the change', async (t) => {
	t.mock.timers.enable({ apis: ['Date'], now: NOW });
	setup();
	const next = '2027-03-12T11:00:00.000Z';
	assert.deepEqual(await restart(next), {
		status: 200,
		body: { moved: [choreId], skipped: [] },
	});
	assert.deepEqual(Object.keys(writes[0] ?? {}).sort(), ['anchorAt', 'nextDueAt', 'updatedAt']);
	assert.deepEqual(audits, ['chore.updated']);
	// The retry finds the date in place.
	assert.deepEqual((await restart(next)).body, { moved: [choreId], skipped: [] });
	assert.equal(writes.length, 1);
});

test('skips a chore that was done or moved meanwhile, or is not overdue', async (t) => {
	t.mock.timers.enable({ apis: ['Date'], now: NOW });
	setup();
	chore.nextDueAt = new Date('2027-04-01T11:00:00Z');
	assert.deepEqual((await restart('2027-03-12T11:00:00Z')).body, {
		moved: [],
		skipped: [choreId],
	});
	setup();
	const today = '2027-03-10T11:00:00.000Z';
	chore.nextDueAt = new Date(today);
	assert.deepEqual((await restart('2027-03-12T11:00:00Z', today)).body.skipped, [choreId]);
	assert.equal(writes.length, 0);
});

test('rejects dates outside the coming week and a limited caller before writing', async (t) => {
	t.mock.timers.enable({ apis: ['Date'], now: NOW });
	setup();
	for (const date of ['2027-03-09T11:00:00Z', '2027-03-17T11:00:00Z']) {
		assert.deepEqual(await restart(date), { status: 400, body: { error: 'due_date_invalid' } });
	}
	limited = true;
	assert.equal((await restart('2027-03-12T11:00:00Z')).status, 429);
	assert.equal(writes.length, 0);
});
