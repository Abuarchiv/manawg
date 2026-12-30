import assert from 'node:assert/strict';
import { mock, test } from 'node:test';
import { withEnv } from '../../../../../tests/support/env';

const now = new Date('2026-09-25T06:00:00.000Z');

type Op = { operator: string; args: unknown[]; text?: string };

const chores = {
	id: 'chores.id',
	title: 'chores.title',
	assignedMemberId: 'chores.assignedMemberId',
	lastReminderAt: 'chores.lastReminderAt',
	nextDueAt: 'chores.nextDueAt',
	wgId: 'chores.wgId',
};
const choreCompletions = { choreId: 'choreCompletions.choreId', completedAt: 'c.completedAt' };
const wgMembers = {
	id: 'wgMembers.id',
	deactivatedAt: 'wgMembers.deactivatedAt',
	pushOptIn: 'wgMembers.pushOptIn',
	notifyChores: 'wgMembers.notifyChores',
	choreReminderLeadDays: 'wgMembers.choreReminderLeadDays',
};
const memberAbsences = {
	memberId: 'memberAbsences.memberId',
	startDate: 'memberAbsences.startDate',
	endDate: 'memberAbsences.endDate',
};
const pushSubscriptions = { memberId: 'pushSubscriptions.memberId' };
const wgs = { id: 'wgs.id', name: 'wgs.name', shareCode: 'wgs.shareCode' };
const idempotencyResponses = {
	scope: 'idempotency.scope',
	key: 'idempotency.key',
	expiresAt: 'idempotency.expiresAt',
	responseBody: 'idempotency.responseBody',
};

const state = {
	candidateWhere: null as Op | null,
	completionsWhere: null as Op | null,
	completedChoreIds: [] as string[],
	orderBy: null as Op[] | null,
	limit: null as number | null,
	inFlight: 0,
	maxInFlight: 0,
	dispatched: [] as string[],
	dispatchSent: 1,
	dispatchError: null as Error | null,
	captured: [] as unknown[],
	payloads: [] as {
		choreId?: string;
		titles?: string[];
		nextDueAt?: string;
		unassigned?: boolean;
	}[],
	tags: [] as (string | undefined)[],
	targets: [] as (string[] | undefined)[],
	stamped: null as unknown[] | null,
	rows: [] as Record<string, unknown>[],
	unassignedRows: [] as Record<string, unknown>[],
	claims: new Set<string>(),
};

const op =
	(operator: string) =>
	(...args: unknown[]): Op => ({ operator, args });
const db = {
	select() {
		let table: unknown;
		let joinsMembers = false;
		const query = {
			from(selected: unknown) {
				table = selected;
				return query;
			},
			innerJoin(joined: unknown) {
				if (joined === wgMembers) joinsMembers = true;
				return query;
			},
			where(predicate: Op) {
				if (table === choreCompletions) {
					state.completionsWhere = predicate;
					return Promise.resolve(state.completedChoreIds.map((choreId) => ({ choreId })));
				}
				// The unassigned-chore query has no member join and finds nothing here.
				if (joinsMembers) state.candidateWhere = predicate;
				return query;
			},
			orderBy(...order: Op[]) {
				if (joinsMembers) state.orderBy = order;
				return query;
			},
			limit(value: number) {
				if (!joinsMembers) return Promise.resolve(state.unassignedRows.slice(0, value));
				state.limit = value;
				return Promise.resolve(state.rows.slice(0, value));
			},
		};
		return query;
	},
	insert(table: unknown) {
		assert.equal(table, idempotencyResponses);
		return {
			values: (row: { key: string }) => ({
				onConflictDoNothing: () => ({
					returning: async () => {
						if (state.claims.has(row.key)) return [];
						state.claims.add(row.key);
						return [{ key: row.key }];
					},
				}),
			}),
		};
	},
	delete(table: unknown) {
		assert.equal(table, idempotencyResponses);
		return {
			where: async (predicate: Op) => {
				const keyCondition = predicate.args[1] as Op;
				state.claims.delete(keyCondition.args[1] as string);
			},
		};
	},
	update(table: unknown) {
		assert.equal(table, chores);
		return {
			set: () => ({
				where: async (predicate: Op) => {
					state.stamped = predicate.args[1] as unknown[];
				},
			}),
		};
	},
};

mock.module('@/core/db/flat-time-zones', {
	namedExports: { flatTimeZones: async () => ['Europe/Berlin'], isReminderTime: () => true },
});
mock.module('@/core/db', {
	namedExports: {
		choreCompletions,
		chores,
		db,
		idempotencyResponses,
		memberAbsences,
		pushSubscriptions,
		wgMembers,
		wgs,
	},
});
mock.module('@/core/infra/cron-auth', { namedExports: { requireCronSecret: () => null } });
mock.module('@/core/infra/observability', {
	namedExports: {
		withCronLogging: (_name: string, handler: unknown) => handler,
		captureException: (err: unknown) => state.captured.push(err),
	},
});
mock.module('@/core/notifications/notification-dispatch', {
	namedExports: {
		dispatchNotification: async (notification: {
			payload: { choreId?: string; titles?: string[] };
			targetMemberIds?: string[];
			tag?: string;
		}) => {
			state.inFlight += 1;
			state.maxInFlight = Math.max(state.maxInFlight, state.inFlight);
			await new Promise((resolve) => setImmediate(resolve));
			state.inFlight -= 1;
			if (state.dispatchError) throw state.dispatchError;
			state.dispatched.push(
				notification.payload.choreId ?? notification.payload.titles?.join('+') ?? '',
			);
			state.payloads.push(notification.payload);
			state.targets.push(notification.targetMemberIds);
			state.tags.push(notification.tag);
			return { sent: state.dispatchSent, failures: [] };
		},
	},
});
mock.module('@/features/events/event-reminder-dispatch', {
	namedExports: { DISPATCH_BATCH_SIZE: 10 },
});
mock.module('drizzle-orm', {
	namedExports: {
		and: op('and'),
		asc: op('asc'),
		eq: op('eq'),
		gte: op('gte'),
		inArray: op('inArray'),
		isNotNull: op('isNotNull'),
		isNull: op('isNull'),
		lte: op('lte'),
		or: op('or'),
		sql: (strings: TemplateStringsArray, ...values: unknown[]): Op => ({
			operator: 'sql',
			args: values,
			text: strings.join('?'),
		}),
	},
});

const { GET } = await import('./route');

let harnessRuns = 0;

function chore(index: number, memberCount = Number.POSITIVE_INFINITY) {
	return {
		id: `chore-${harnessRuns}-${index}`,
		title: `Chore ${index}`,
		nextDueAt: new Date('2026-09-23T08:00:00.000Z'),
		assignedMemberId: `member-${index % memberCount}`,
		lastReminderAt: null,
		wgId: 'wg-1',
		wgName: 'WG',
		shareCode: 'MTE8PZAT',
	};
}

function harness({
	choreCount,
	unassignedCount = 0,
	memberCount,
}: {
	choreCount: number;
	unassignedCount?: number;
	/** Spreads the chores over this many members; by default every chore has its own. */
	memberCount?: number;
}) {
	harnessRuns += 1;
	Object.assign(state, {
		candidateWhere: null,
		completionsWhere: null,
		completedChoreIds: [],
		orderBy: null,
		limit: null,
		inFlight: 0,
		maxInFlight: 0,
		dispatched: [],
		dispatchSent: 1,
		dispatchError: null,
		captured: [],
		payloads: [],
		tags: [],
		targets: [],
		stamped: null,
		claims: new Set<string>(),
		rows: Array.from({ length: choreCount }, (_, index) => chore(index, memberCount)),
		unassignedRows: Array.from({ length: unassignedCount }, (_, index) => ({
			...chore(index),
			id: `orphan-${harnessRuns}-${index}`,
			title: `Unassigned ${index}`,
			assignedMemberId: null,
		})),
	});
	return {
		state,
		get: () => GET(new Request('https://example.test/api/cron/chore-reminders') as never),
	};
}

async function withCronSecret<T>(run: () => Promise<T>): Promise<T> {
	return withEnv({ CRON_SECRET: 'test-cron-secret' }, run);
}

test('chore reminder candidates are bounded to a recent window and capped', async (t) => {
	t.mock.timers.enable({ apis: ['Date'], now });
	const { state, get } = harness({ choreCount: 3 });
	await withCronSecret(async () => {
		const response = await get();
		assert.deepEqual(await response.json(), { ok: true, sent: 3 });
	});

	const conditions = (state.candidateWhere?.args ?? []) as Op[];
	const lookback = conditions.find(
		(condition) =>
			condition.operator === 'or' &&
			(condition.args as Op[]).some((inner) => inner.operator === 'gte') &&
			(condition.args as Op[]).some((inner) => inner.operator === 'sql'),
	);
	assert.ok(lookback, 'nextDueAt lookback is a top-level condition');
	const lowerBound = (lookback.args as Op[]).find((inner) => inner.operator === 'gte');
	assert.ok(lowerBound, 'nextDueAt needs a lower bound');
	assert.equal((lowerBound.args[1] as Date).toISOString(), '2026-09-23T22:00:00.000Z');
	const absenceLookback = (lookback.args as Op[]).find((inner) => inner.operator === 'sql');
	assert.ok(absenceLookback, 'the lookback also reaches back to the end of the last absence');
	assert.deepEqual(absenceLookback.args.slice(1), [
		'chores.assignedMemberId',
		new Date('2026-09-25T21:59:59.999Z'),
		new Date('2026-09-23T22:00:00.000Z'),
	]);
	assert.ok(
		conditions.some(
			(condition) =>
				condition.operator === 'or' &&
				(condition.args as Op[]).some((inner) => inner.args[0] === 'chores.lastReminderAt'),
		),
		'throttled chores are excluded in SQL so the cap drains the backlog',
	);
	assert.ok(
		conditions.some(
			(condition) =>
				condition.operator === 'eq' &&
				condition.args[0] === 'wgMembers.pushOptIn' &&
				condition.args[1] === true,
		),
		'assignees without push opt-in are excluded in SQL',
	);
	assert.ok(
		conditions.some(
			(condition) =>
				condition.operator === 'eq' &&
				condition.args[0] === 'wgMembers.notifyChores' &&
				condition.args[1] === true,
		),
		'assignees with muted chore notifications are excluded in SQL',
	);
	const subscriptionFilter = conditions.find(
		(condition) => condition.operator === 'sql' && /exists/.test(condition.text ?? ''),
	);
	assert.ok(subscriptionFilter, 'assignees without a push subscription are excluded in SQL');
	assert.deepEqual(subscriptionFilter.args.slice(1), [
		'pushSubscriptions.memberId',
		'wgMembers.id',
	]);
	const absenceFilter = conditions.find(
		(condition) => condition.operator === 'sql' && /not exists/.test(condition.text ?? ''),
	);
	assert.ok(absenceFilter, 'assignees who are absent today are excluded in SQL');
	assert.deepEqual(absenceFilter.args.slice(1), [
		'memberAbsences.memberId',
		'chores.assignedMemberId',
		'memberAbsences.startDate',
		new Date('2026-09-25T21:59:59.999Z'),
		'memberAbsences.endDate',
		new Date('2026-09-24T22:00:00.000Z'),
	]);
	assert.equal(state.limit, 500);
	assert.equal(
		state.payloads[0]?.nextDueAt,
		'2026-09-23T08:00:00.000Z',
		'the push copy needs nextDueAt to say whether the chore is overdue',
	);
	assert.deepEqual(
		(state.orderBy ?? []).map((order) => order.args[0]),
		['chores.lastReminderAt', 'chores.nextDueAt', 'chores.id'],
	);
	assert.match(state.orderBy?.[0]?.text ?? '', /asc nulls first/);
});

test('a large reminder backlog is dispatched in batches of ten', async (t) => {
	t.mock.timers.enable({ apis: ['Date'], now });
	const { state, get } = harness({ choreCount: 45 });
	await withCronSecret(async () => {
		const response = await get();
		assert.deepEqual(await response.json(), { ok: true, sent: 45 });
	});

	assert.equal(state.maxInFlight, 10);
	assert.equal(state.dispatched.length, 45);
	assert.equal(state.stamped?.length, 45);
	assert.equal(new Set(state.stamped).size, 45);
});

test('a chore nobody is assigned to is announced to the whole WG', async (t) => {
	t.mock.timers.enable({ apis: ['Date'], now });
	const { state, get } = harness({ choreCount: 1, unassignedCount: 1 });
	await withCronSecret(async () => {
		const response = await get();
		assert.deepEqual(await response.json(), { ok: true, sent: 2 });
	});

	const orphan = state.payloads.findIndex((payload) => payload.choreId?.startsWith('orphan-'));
	assert.equal(state.payloads[orphan]?.unassigned, true);
	assert.equal(state.targets[orphan], undefined, 'no target list means every eligible member');
	const assigned = state.payloads.findIndex((payload) => payload.choreId?.startsWith('chore-'));
	assert.deepEqual(state.targets[assigned], ['member-0']);
	assert.equal(state.payloads[assigned]?.unassigned, undefined);
});

test('only a completion since Berlin midnight and a reminder within 18 hours suppress a reminder', async (t) => {
	t.mock.timers.enable({ apis: ['Date'], now });
	const { state, get } = harness({ choreCount: 2 });
	state.completedChoreIds = [`chore-${harnessRuns}-0`];
	await withCronSecret(async () => {
		const response = await get();
		assert.deepEqual(await response.json(), { ok: true, sent: 1 });
	});

	assert.deepEqual(state.dispatched, [`chore-${harnessRuns}-1`]);
	const completionConditions = (state.completionsWhere?.args ?? []) as Op[];
	const sinceMidnight = completionConditions.find(
		(condition) => condition.operator === 'gte' && condition.args[0] === 'c.completedAt',
	);
	assert.ok(sinceMidnight, 'completions are filtered by completedAt');
	assert.equal(
		(sinceMidnight.args[1] as Date).toISOString(),
		'2026-09-24T22:00:00.000Z',
		'a completion from earlier in the week does not count as done today',
	);

	const conditions = (state.candidateWhere?.args ?? []) as Op[];
	const throttle = conditions.find(
		(condition) =>
			condition.operator === 'or' &&
			(condition.args as Op[]).some((inner) => inner.args[0] === 'chores.lastReminderAt'),
	);
	const cutoff = (throttle?.args as Op[] | undefined)?.find((inner) => inner.operator === 'lte');
	assert.ok(cutoff, 'the throttle compares lastReminderAt with a cutoff');
	assert.equal((cutoff.args[1] as Date).toISOString(), '2026-09-24T18:00:00.000Z');
});

test('chores due later today are candidates up to the end of the Berlin day', async (t) => {
	t.mock.timers.enable({ apis: ['Date'], now });
	const { state, get } = harness({ choreCount: 1 });
	await withCronSecret(async () => {
		await get();
	});

	const conditions = (state.candidateWhere?.args ?? []) as Op[];
	const dueCutoff = conditions.find(
		(condition) =>
			condition.operator === 'or' &&
			(condition.args as Op[]).some(
				(inner) => inner.operator === 'lte' && inner.args[0] === 'chores.nextDueAt',
			),
	);
	assert.ok(dueCutoff, 'nextDueAt has an upper bound');
	const [sameDay, withLead] = dueCutoff.args as [Op, Op];
	assert.equal((sameDay.args[1] as Date).toISOString(), '2026-09-25T21:59:59.999Z');
	// Only assignees who chose the day-before heads-up see tomorrow's chores.
	assert.equal(withLead.operator, 'and');
	const [leadChoice, tomorrowCutoff] = withLead.args as [Op, Op];
	assert.deepEqual(
		[leadChoice.operator, leadChoice.args],
		['gte', ['wgMembers.choreReminderLeadDays', 1]],
	);
	assert.equal((tomorrowCutoff.args[1] as Date).toISOString(), '2026-09-26T21:59:59.999Z');
});

test('moved-out assignees are excluded from the candidates', async (t) => {
	t.mock.timers.enable({ apis: ['Date'], now });
	const { state, get } = harness({ choreCount: 1 });
	await withCronSecret(async () => {
		await get();
	});

	const conditions = (state.candidateWhere?.args ?? []) as Op[];
	assert.ok(
		conditions.some(
			(condition) =>
				condition.operator === 'isNull' && condition.args[0] === 'wgMembers.deactivatedAt',
		),
		'assignees with a deactivation date are filtered in SQL',
	);
});

test('a dispatch that reaches nobody releases its claim and does not stamp the chore', async (t) => {
	t.mock.timers.enable({ apis: ['Date'], now });
	const { state, get } = harness({ choreCount: 2 });
	state.dispatchSent = 0;
	await withCronSecret(async () => {
		const response = await get();
		assert.deepEqual(await response.json(), { ok: true, sent: 0 });
	});

	assert.equal(state.dispatched.length, 2, 'both chores were attempted');
	assert.equal(state.stamped, null, 'no lastReminderAt is written for an undelivered reminder');
	assert.equal(state.claims.size, 0, 'the claims are released so the next run can retry');
});

test('a dispatch that throws is reported, releases its claim and answers 503', async (t) => {
	t.mock.timers.enable({ apis: ['Date'], now });
	const { state, get } = harness({ choreCount: 2 });
	state.dispatchError = new Error('db down');
	await withCronSecret(async () => {
		const response = await get();
		assert.equal(response.status, 503);
		assert.deepEqual(await response.json(), { ok: false, sent: 0, failed: 2 });
	});

	assert.equal(state.captured.length, 2, 'every thrown dispatch error reaches error reporting');
	assert.equal(state.claims.size, 0, 'the claims are released so the next run can retry');
});

test('several due chores of one member are one push, all stamped', async (t) => {
	t.mock.timers.enable({ apis: ['Date'], now });
	const { state, get } = harness({ choreCount: 3, memberCount: 1 });
	await withCronSecret(async () => {
		assert.deepEqual(await (await get()).json(), { ok: true, sent: 3 });
	});
	assert.equal(state.payloads.length, 1, 'one dispatch for the member');
	assert.deepEqual(state.payloads[0]?.titles, ['Chore 0', 'Chore 1', 'Chore 2']);
	assert.equal(state.payloads[0]?.choreId, undefined);
	assert.deepEqual(state.targets[0], ['member-0']);
	assert.equal(state.tags[0], 'chores:wg-1');
	assert.equal(state.stamped?.length, 3, 'every chore of the bundle is stamped');
});

test('a bundle without a delivered push releases every claim and stamps nothing', async (t) => {
	t.mock.timers.enable({ apis: ['Date'], now });
	const { state, get } = harness({ choreCount: 3, memberCount: 1 });
	state.dispatchSent = 0;
	await withCronSecret(async () => {
		assert.deepEqual(await (await get()).json(), { ok: true, sent: 0 });
	});
	assert.equal(state.stamped, null);
	assert.equal(state.claims.size, 0);
});

test('a chore with its own member keeps the single-chore push and no tag', async (t) => {
	t.mock.timers.enable({ apis: ['Date'], now });
	const { state, get } = harness({ choreCount: 2 });
	await withCronSecret(async () => {
		await get();
	});
	assert.equal(state.payloads.length, 2);
	assert.equal(state.payloads[0]?.titles, undefined);
	assert.deepEqual(state.tags, [undefined, undefined]);
});

test('unassigned chores of one WG are bundled for everyone, under their own tag', async (t) => {
	t.mock.timers.enable({ apis: ['Date'], now });
	const { state, get } = harness({ choreCount: 0, unassignedCount: 2 });
	await withCronSecret(async () => {
		await get();
	});
	assert.equal(state.payloads.length, 1);
	assert.equal(state.payloads[0]?.unassigned, true);
	assert.deepEqual(state.payloads[0]?.titles, ['Unassigned 0', 'Unassigned 1']);
	assert.equal(state.targets[0], undefined);
	assert.equal(state.tags[0], 'chores:wg-1:unassigned');
});
