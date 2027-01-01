import assert from 'node:assert/strict';
import { mock, test } from 'node:test';

const wgId = '22222222-2222-4222-8222-222222222222';
const me = '33333333-3333-4333-8333-333333333333';
const mina = '44444444-4444-4444-8444-444444444444';
const tom = '55555555-5555-4555-8555-555555555555';
const absenceId = '66666666-6666-4666-8666-666666666666';
const choreId = '11111111-1111-4111-8111-111111111111';

const chores = { id: 'id', wgId: 'wg', updatedAt: 'updated_at' };
const memberAbsences = {
	id: 'id',
	wgId: 'wg',
	memberId: 'member',
	startDate: 'start',
	endDate: 'end',
};

const day = (key: string) => new Date(`${key}T11:00:00Z`);
const absence = (id: string, memberId: string, start: string, end: string) => ({
	id,
	memberId,
	startDate: day(start),
	endDate: day(end),
});

let absences: ReturnType<typeof absence>[];
type Row = { id: string; title: string; assignedMemberId: string; nextDueAt: Date };
let chore: Row;
let more: Row[] = [];
let activeMembers: Set<string>;
let writes: Record<string, unknown>[];
let pushes: Record<string, unknown>[];
let audits = 0;

function setup() {
	absences = [absence(absenceId, me, '2027-02-01', '2027-02-07')];
	chore = { id: choreId, title: 'Bad', assignedMemberId: me, nextDueAt: day('2027-02-03') };
	activeMembers = new Set([me, mina, tom]);
	more = [];
	writes = [];
	pushes = [];
	audits = 0;
}

const tx = {
	select: () => ({
		from: (table: unknown) => ({
			where: () =>
				table === memberAbsences
					? Promise.resolve(absences)
					: { orderBy: () => ({ for: async () => [chore, ...more] }) },
		}),
	}),
	update: () => ({
		set: (values: Record<string, unknown>) => ({
			where: () => ({
				returning: async () => {
					// The route updates the rows in the order it read them.
					const row = [chore, ...more][writes.length] ?? chore;
					writes.push(values);
					row.assignedMemberId = values.assignedMemberId as string;
					return [row];
				},
			}),
		}),
	}),
};

mock.module('@/core/audit', {
	namedExports: {
		recordAuditEvent: async () => {
			audits++;
		},
	},
});
mock.module('@/core/db', { namedExports: { chores, memberAbsences, db: {} } });
mock.module('@/core/db/member-departure', {
	namedExports: {
		lockActiveMember: async (_tx: unknown, _wg: string, id: string) => activeMembers.has(id),
	},
});
mock.module('@/core/db/transaction', {
	namedExports: { withTransaction: async (fn: (t: typeof tx) => Promise<unknown>) => fn(tx) },
});
mock.module('@/core/guards/api-auth', {
	namedExports: {
		UUID_PATTERN: /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
	},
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
	namedExports: { checkRateLimit: async () => ({ success: true }), wgWriteLimiter: {} },
});
mock.module('@/core/notifications/notification-dispatch', {
	namedExports: {
		dispatchNotificationSafely: async (input: Record<string, unknown>) => {
			pushes.push(input);
			return { warning: null };
		},
	},
});
mock.module('@/features/chores/server/resolve-swap-request', {
	namedExports: { closeChoreSwapRequest: async () => undefined },
});
mock.module('drizzle-orm', {
	namedExports: {
		and: () => null,
		eq: () => null,
		inArray: () => null,
		sql: () => null,
	},
});

const { POST } = await import('./route');

async function handOver(toMemberId = mina, id = absenceId, choreIds = [choreId]) {
	const response = await POST(
		new Request('https://example.invalid/x', {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify({ handovers: choreIds.map((each) => ({ choreId: each, toMemberId })) }),
		}) as never,
		{ params: Promise.resolve({ code: 'MTE8PZAT', id }) } as never,
	);
	return { status: response.status, body: await response.json() };
}

test('hands a chore of the caller to a flatmate, once', async () => {
	setup();
	assert.deepEqual(await handOver(), {
		status: 200,
		body: { handedOver: [choreId], skipped: [] },
	});
	assert.equal(writes[0]?.assignedMemberId, mina);
	assert.equal(audits, 1);
	// The retry finds the chore where it put it.
	assert.deepEqual((await handOver()).body, { handedOver: [choreId], skipped: [] });
	assert.equal(writes.length, 1);
	assert.equal(audits, 1);
});

test('skips a chore that may not be handed over', async () => {
	const cases: Array<[string, () => void]> = [
		['it is someone else’s', () => (chore.assignedMemberId = tom)],
		['it fell out of the absence', () => (chore.nextDueAt = day('2027-02-08'))],
		['the target moved out', () => activeMembers.delete(mina)],
		[
			'the target is away that day',
			() => absences.push(absence('other', mina, '2027-02-03', '2027-02-03')),
		],
	];
	for (const [reason, change] of cases) {
		setup();
		change();
		assert.deepEqual((await handOver()).body, { handedOver: [], skipped: [choreId] }, reason);
		assert.equal(writes.length, 0, reason);
	}
	setup();
	assert.deepEqual((await handOver(me)).body, { handedOver: [], skipped: [choreId] });
});

test('only the own absence can hand chores over', async () => {
	setup();
	absences = [absence(absenceId, mina, '2027-02-01', '2027-02-07')];
	assert.equal((await handOver(tom)).status, 404);
	assert.equal(writes.length, 0);
});

test('a push goes out only for a chore that is due soon', async (t) => {
	setup();
	await handOver();
	assert.equal(pushes.length, 0);
	t.mock.timers.enable({ apis: ['Date'], now: day('2027-02-03').getTime() });
	setup();
	await handOver();
	assert.deepEqual(pushes[0]?.targetMemberIds, [mina]);
});

test('several chores for one person send a single push, for the first that falls due', async (t) => {
	t.mock.timers.enable({ apis: ['Date'], now: day('2027-02-03').getTime() });
	setup();
	const earlier = '77777777-7777-4777-8777-777777777777';
	more = [{ id: earlier, title: 'Flur', assignedMemberId: me, nextDueAt: day('2027-02-02') }];
	await handOver(mina, absenceId, [choreId, earlier]);
	assert.equal(writes.length, 2);
	assert.equal(pushes.length, 1);
	assert.equal((pushes[0] as { payload: { choreId: string } }).payload.choreId, earlier);
});
