import assert from 'node:assert/strict';
import test from 'node:test';
import { planWeeks, weekdayIndex } from '../src/features/chores/chore-week';

const chore = (id: string, nextDueAt: string, lastCompletedAt: string | null = null) => ({
	id,
	nextDueAt,
	lastCompletedAt,
});

test('the calendar runs from Monday to Sunday over two weeks, across the year', () => {
	// Sunday evening in Berlin is still part of the running week.
	const weeks = planWeeks([], Date.parse('2026-12-27T23:30:00+01:00'));
	assert.deepEqual(
		weeks.map((week) => [week[0]?.key, week[6]?.key]),
		[
			['2026-12-21', '2026-12-27'],
			['2026-12-28', '2027-01-03'],
		],
	);
	assert.equal(weekdayIndex('2026-12-27'), 6);
});

test('a chore stands on its Berlin due day and on the day it was last done', () => {
	const [week] = planWeeks(
		[
			chore('late-evening', '2026-12-23T23:30:00.000Z', '2026-12-21T10:00:00.000Z'),
			chore('unreadable', 'not-a-date'),
		],
		Date.parse('2026-12-23T12:00:00+01:00'),
	);
	assert.deepEqual(
		week
			?.filter((day) => day.due.length + day.done.length > 0)
			.map((day) => [day.key, day.due.map((c) => c.id), day.done.map((c) => c.id)]),
		[
			['2026-12-21', [], ['late-evening']],
			['2026-12-24', ['late-evening'], []],
		],
	);
});
