import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { resolve } from 'node:path';
import test from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';

const appRoot = fileURLToPath(new URL('..', import.meta.url));
registerHooks({
	resolve(specifier, context, nextResolve) {
		if (specifier.startsWith('@/')) {
			const path = resolve(appRoot, 'src', `${specifier.slice(2)}.ts`);
			return nextResolve(pathToFileURL(path).href, context);
		}
		return nextResolve(specifier, context);
	},
});

const { computeNextDueAt, isLateCompletion } = await import(
	'../src/features/chores/chore-recurrence.ts'
);
const { getChorePlanHealth } = await import('../src/features/chores/chore-status.ts');

const berlin = new Intl.DateTimeFormat('sv-SE', {
	timeZone: 'Europe/Berlin',
	year: 'numeric',
	month: '2-digit',
	day: '2-digit',
	hour: '2-digit',
	minute: '2-digit',
	hourCycle: 'h23',
});
const inBerlin = (date: Date) => berlin.format(date);

test('monthly chores keep the month-end anchor across clamps (31.01 → 28.02 → 31.03 → 30.04)', () => {
	const created = new Date('2026-01-31T08:00:00.000Z'); // 31.01. 09:00 Berlin
	let due = computeNextDueAt(created, 1, created, 'Europe/Berlin', 'months');
	const anchorAt = created;
	const seen = [inBerlin(due)];
	for (let cycle = 0; cycle < 3; cycle++) {
		// Complete on the due day, but hours after the due time.
		const completedAt = new Date(due.getTime() + 9 * 60 * 60 * 1000);
		assert.equal(isLateCompletion(due, completedAt, 'Europe/Berlin'), false);
		due = computeNextDueAt(due, 1, completedAt, 'Europe/Berlin', 'months', anchorAt);
		seen.push(inBerlin(due));
	}
	assert.deepEqual(seen, [
		'2026-02-28 09:00',
		'2026-03-31 09:00',
		'2026-04-30 09:00',
		'2026-05-31 09:00',
	]);
});

test('a monthly chore due at Berlin midnight keeps its Berlin calendar day', () => {
	const due = new Date('2026-02-28T23:00:00.000Z'); // 01.03. 00:00 Berlin
	const next = computeNextDueAt(due, 1, due, 'Europe/Berlin', 'months', due);
	assert.equal(inBerlin(next), '2026-04-01 00:00');
});

test('a late completion re-anchors the cycle on the completion day', () => {
	const due = new Date('2026-03-10T08:00:00.000Z');
	const completedAt = new Date('2026-03-13T17:30:00.000Z');
	assert.equal(isLateCompletion(due, completedAt, 'Europe/Berlin'), true);
	assert.equal(
		inBerlin(computeNextDueAt(due, 1, completedAt, 'Europe/Berlin', 'months', due)),
		'2026-04-13 18:30',
	);
	assert.equal(
		inBerlin(computeNextDueAt(due, 7, completedAt, 'Europe/Berlin', 'days')),
		'2026-03-20 18:30',
	);
});

test('early completions keep the cadence', () => {
	const due = new Date('2026-03-10T08:00:00.000Z');
	const completedAt = new Date('2026-03-08T08:00:00.000Z');
	assert.equal(
		inBerlin(computeNextDueAt(due, 7, completedAt, 'Europe/Berlin', 'days')),
		'2026-03-17 09:00',
	);
});

test('day intervals step Berlin calendar days across DST (no weekday shift)', () => {
	// 19.10.2026 00:00 CEST; Berlin switches to CET on 25.10.2026.
	const autumn = new Date('2026-10-18T22:00:00.000Z');
	const next = computeNextDueAt(autumn, 6, autumn, 'Europe/Berlin', 'days');
	assert.equal(inBerlin(next), '2026-10-25 00:00');
	assert.equal(next.toISOString(), '2026-10-24T22:00:00.000Z');

	// 23.03.2026 23:30 CET; Berlin switches to CEST on 29.03.2026.
	const spring = new Date('2026-03-23T22:30:00.000Z');
	assert.equal(
		inBerlin(computeNextDueAt(spring, 7, spring, 'Europe/Berlin', 'days')),
		'2026-03-30 23:30',
	);
});

test('a wall time inside the spring-forward gap moves to the next valid hour', () => {
	const due = new Date('2026-03-28T01:30:00.000Z'); // 28.03. 02:30 CET
	assert.equal(
		inBerlin(computeNextDueAt(due, 1, due, 'Europe/Berlin', 'days')),
		'2026-03-29 03:30',
	);
});

test('a chore pushed out of the spring-forward gap returns to its anchor time afterwards', () => {
	const anchorAt = new Date('2026-03-27T01:30:00.000Z'); // 27.03. 02:30 CET
	const gapNight = computeNextDueAt(
		new Date('2026-03-28T01:30:00.000Z'),
		1,
		new Date('2026-03-28T01:30:00.000Z'),
		'Europe/Berlin',
		'days',
		anchorAt,
	);
	assert.equal(inBerlin(gapNight), '2026-03-29 03:30');
	const after = computeNextDueAt(gapNight, 1, gapNight, 'Europe/Berlin', 'days', anchorAt);
	assert.equal(inBerlin(after), '2026-03-30 02:30');
});

test('a due time the user moved away from the anchor is kept', () => {
	const anchorAt = new Date('2026-03-27T01:30:00.000Z'); // 02:30 Berlin
	const due = new Date('2026-04-01T07:00:00.000Z'); // 09:00 CEST
	assert.equal(
		inBerlin(computeNextDueAt(due, 1, due, 'Europe/Berlin', 'days', anchorAt)),
		'2026-04-02 09:00',
	);
});

test('interval 0 keeps the previous due date', () => {
	const due = new Date('2026-03-10T08:00:00.000Z');
	assert.equal(
		computeNextDueAt(due, 0, new Date(), 'Europe/Berlin', 'days').getTime(),
		due.getTime(),
	);
});

test('getChorePlanHealth counts gaps and due-today on Berlin days', () => {
	const now = Date.parse('2026-09-23T10:00:00.000Z');
	assert.deepEqual(getChorePlanHealth([], 'Europe/Berlin', now), { gaps: 0, dueToday: 0 });
	const health = getChorePlanHealth(
		[
			{ nextDueAt: '2026-09-20T10:00:00.000Z' },
			{ nextDueAt: '2026-09-22T10:00:00.000Z' },
			{ nextDueAt: '2026-09-23T21:30:00.000Z' },
			{ nextDueAt: '2026-09-23T22:30:00.000Z' },
		],
		'Europe/Berlin',
		now,
	);
	assert.deepEqual(health, { gaps: 2, dueToday: 1 });
});

test('an anchor at 02:00 sharp counts as inside the spring-forward gap', () => {
	const anchorAt = new Date('2026-03-28T01:00:00.000Z'); // 28.03. 02:00 CET
	const gapNight = computeNextDueAt(anchorAt, 1, anchorAt, 'Europe/Berlin', 'days', anchorAt);
	assert.equal(inBerlin(gapNight), '2026-03-29 03:00');
	assert.equal(
		inBerlin(computeNextDueAt(gapNight, 1, gapNight, 'Europe/Berlin', 'days', anchorAt)),
		'2026-03-30 02:00',
	);
});

test('an anchor at 03:00 is after the gap, so a due time an hour later stays', () => {
	const anchorAt = new Date('2026-03-28T02:00:00.000Z'); // 28.03. 03:00 CET
	const moved = new Date('2026-03-29T02:00:00.000Z'); // 29.03. 04:00 CEST
	assert.equal(
		inBerlin(computeNextDueAt(moved, 1, moved, 'Europe/Berlin', 'days', anchorAt)),
		'2026-03-30 04:00',
	);
});

test('seconds of the due time carry over to the next cycle', () => {
	const due = new Date('2026-06-01T08:00:30.500Z');
	assert.equal(
		computeNextDueAt(due, 7, due, 'Europe/Berlin', 'days').toISOString(),
		'2026-06-08T08:00:30.500Z',
	);
});

test('an interval that is not a number keeps the due date', () => {
	const due = new Date('2026-06-01T08:00:00.000Z');
	for (const interval of [Number.NaN, Number.POSITIVE_INFINITY]) {
		assert.equal(computeNextDueAt(due, interval, due, 'Europe/Berlin').getTime(), due.getTime());
	}
});

test('a fixed chore completed late keeps its weekday and time of day', () => {
	const due = new Date('2026-03-10T08:00:00.000Z'); // Tue 09:00 Berlin
	const completedAt = new Date('2026-03-13T17:30:00.000Z'); // Fri evening
	const next = computeNextDueAt(due, 7, completedAt, 'Europe/Berlin', 'days', due, 'fixed');
	assert.equal(inBerlin(next), '2026-03-17 09:00');
	// The floating mode re-anchors on the completion, as before.
	assert.equal(
		inBerlin(computeNextDueAt(due, 7, completedAt, 'Europe/Berlin', 'days', due)),
		'2026-03-20 18:30',
	);
});

test('a fixed chore skips every missed interval and a completion tap time is not the anchor', () => {
	const due = new Date('2026-03-03T08:00:00.000Z'); // Tue 09:00
	const completedAt = new Date('2026-03-24T20:00:00.000Z'); // three weeks later, Tue evening
	assert.equal(
		inBerlin(computeNextDueAt(due, 7, completedAt, 'Europe/Berlin', 'days', due, 'fixed')),
		'2026-03-31 09:00',
	);
});

test('an early or same-day completion of a fixed chore advances exactly one interval', () => {
	const due = new Date('2026-03-10T08:00:00.000Z');
	for (const completedAt of [
		new Date('2026-03-07T10:00:00.000Z'),
		new Date('2026-03-10T15:00:00.000Z'),
	]) {
		assert.equal(
			inBerlin(computeNextDueAt(due, 7, completedAt, 'Europe/Berlin', 'days', due, 'fixed')),
			'2026-03-17 09:00',
		);
	}
});

test('a fixed monthly chore stays on its day of the month across clamps and missed months', () => {
	const anchorAt = new Date('2026-01-31T08:00:00.000Z');
	const due = new Date('2026-02-28T08:00:00.000Z'); // clamped first due date
	const completedAt = new Date('2026-05-02T10:00:00.000Z'); // March and April were missed
	assert.equal(
		inBerlin(computeNextDueAt(due, 1, completedAt, 'Europe/Berlin', 'months', anchorAt, 'fixed')),
		'2026-05-31 09:00',
	);
});

test('a fixed daily chore keeps its local time across the DST switch', () => {
	const due = new Date('2026-03-27T07:00:00.000Z'); // 08:00 CET
	const completedAt = new Date('2026-04-02T12:00:00.000Z');
	assert.equal(
		inBerlin(computeNextDueAt(due, 1, completedAt, 'Europe/Berlin', 'days', due, 'fixed')),
		'2026-04-03 08:00',
	);
});
