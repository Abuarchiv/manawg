import assert from 'node:assert/strict';
import { test } from 'node:test';
import { berlinDayKey } from '@/core/utils/berlin-day';
import { planRestart } from './restart-plan';

// 30 January, 00:30 in Berlin, still the 29th in UTC.
const now = new Date('2027-01-29T23:30:00Z');
const chore = (id: string, nextDueAt: string, intervalDays = 7) => ({
	id,
	nextDueAt,
	intervalDays,
	recurrenceType: 'days' as const,
});
const stale = [
	chore('a', '2027-01-23T11:00:00Z'),
	chore('b', '2027-01-20T11:00:00Z'),
	chore('c', '2027-01-10T17:00:00Z'),
];

test('only offered once three chores have waited a week or more', () => {
	assert.equal(planRestart(stale.slice(1), 'Europe/Berlin', now), null);
	// 24 January is six Berlin days ago.
	assert.equal(
		planRestart([...stale.slice(1), chore('d', '2027-01-24T11:00:00Z')], 'Europe/Berlin', now),
		null,
	);
	assert.equal(planRestart(stale, 'Europe/Berlin', now)?.length, 3);
});

test('everything overdue starts from today, frequent first, keeping its time of day', () => {
	const chores = [
		...stale,
		chore('bin', '2027-01-29T11:00:00Z', 2),
		chore('today', '2027-01-30T11:00:00Z'),
		chore('e', '2027-01-21T11:00:00Z', 30),
		chore('f', '2027-01-22T11:00:00Z', 30),
		chore('g', '2027-01-22T12:00:00Z', 30),
		chore('h', '2027-01-22T13:00:00Z', 30),
	];
	const plan = planRestart(chores, 'Europe/Berlin', now) ?? [];
	assert.deepEqual(
		plan.map((entry) => [entry.chore.id, berlinDayKey(new Date(entry.nextDueAt))]),
		[
			['bin', '2027-01-30'],
			['c', '2027-01-31'],
			['b', '2027-02-01'],
			['a', '2027-02-02'],
			['e', '2027-02-03'],
			['f', '2027-02-04'],
			['g', '2027-02-05'],
			// After a week the days repeat.
			['h', '2027-01-30'],
		],
	);
	assert.equal(plan[1]?.nextDueAt, '2027-01-31T17:00:00.000Z');
});

test('a chore on a fixed day stays out, a daily one may move', () => {
	const fixed = { ...chore('bins', '2027-01-19T11:00:00Z'), scheduleMode: 'fixed' as const };
	const daily = { ...chore('dishes', '2027-01-19T11:00:00Z', 1), scheduleMode: 'fixed' as const };
	assert.deepEqual(
		planRestart([...stale, fixed, daily], 'Europe/Berlin', now)?.map((entry) => entry.chore.id),
		['dishes', 'c', 'b', 'a'],
	);
	assert.equal(planRestart([...stale.slice(1), fixed], 'Europe/Berlin', now), null);
});
