import assert from 'node:assert/strict';
import test from 'node:test';
import { weekStartOf } from '../src/core/utils/week-start';
import { planWeeks, weekdayIndex } from '../src/features/chores/chore-week';

const chore = (id: string, nextDueAt: string, lastCompletedAt: string | null = null) => ({
	id,
	nextDueAt,
	lastCompletedAt,
	lastCompletedByName: lastCompletedAt && 'Mina',
	// Once, unless a test sets a rhythm.
	intervalDays: 0,
	recurrenceType: 'days' as const,
});

test('the calendar runs from Monday to Sunday over two weeks, across the year', () => {
	// Sunday evening in Berlin is still part of the running week.
	const weeks = planWeeks([], [], 'Europe/Berlin', Date.parse('2026-12-27T23:30:00+01:00'));
	assert.deepEqual(
		weeks.map((week) => [week[0]?.key, week[6]?.key]),
		[
			['2026-12-21', '2026-12-27'],
			['2026-12-28', '2027-01-03'],
		],
	);
	assert.equal(weekdayIndex('2026-12-27'), 6);
});

test('the week begins on the day usual in the country of the flat', () => {
	const week = (currency: string, timeZone: string) =>
		planWeeks(
			[],
			[],
			timeZone,
			Date.parse('2027-01-02T12:00:00Z'),
			weekStartOf({ currency, timeZone }),
		)[0]?.map(({ key }) => key);
	assert.equal(week('USD', 'America/New_York')?.[0], '2026-12-27');
	assert.equal(week('EGP', 'Africa/Cairo')?.[0], '2027-01-02');
	assert.equal(week('GBP', 'Europe/London')?.[0], '2026-12-28');
	assert.equal(week('USD', 'Europe/Berlin')?.[0], '2026-12-28');
	assert.equal(week('AUD', 'Australia/Sydney')?.[0], '2026-12-28');
});

test('a chore stands on its Berlin due day and on the day it was last done', () => {
	const [week] = planWeeks(
		[
			chore('late-evening', '2026-12-23T23:30:00.000Z', '2026-12-21T10:00:00.000Z'),
			chore('unreadable', 'not-a-date'),
		],
		[],
		'Europe/Berlin',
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

test('a daily chore keeps the check on every day it was done', () => {
	const done = (completedAt: string, completedByName: string) => ({
		choreId: 'dishes',
		completedAt,
		completedByName,
	});
	const [week] = planWeeks(
		[chore('dishes', '2026-12-24T12:00:00+01:00', '2026-12-23T19:00:00+01:00')],
		[
			done('2026-12-21T08:00:00+01:00', 'Jonas'),
			done('2026-12-21T19:00:00+01:00', 'Lena'),
			// Still the 22nd in Berlin.
			done('2026-12-22T22:30:00.000Z', 'Jonas'),
		],
		'Europe/Berlin',
		Date.parse('2026-12-23T20:00:00+01:00'),
	);
	assert.deepEqual(
		week
			?.filter((day) => day.done.length > 0)
			.map((day) => [day.key, day.done.map((c) => c.lastCompletedByName)]),
		[
			['2026-12-21', ['Lena']],
			['2026-12-22', ['Jonas']],
			['2026-12-23', ['Mina']],
		],
	);
});

test('only the last completion can wait for the server, earlier days are saved', () => {
	const [week] = planWeeks(
		[
			{
				...chore('dishes', '2026-12-24T12:00:00+01:00', '2026-12-23T19:00:00+01:00'),
				unsent: true,
			},
		],
		[
			{
				choreId: 'dishes',
				completedAt: '2026-12-21T19:00:00+01:00',
				completedByName: 'Lena',
			},
		],
		'Europe/Berlin',
		Date.parse('2026-12-23T20:00:00+01:00'),
	);
	assert.deepEqual(
		week
			?.filter((day) => day.done.length > 0)
			.map((day) => [day.key, day.done.map((c) => c.unsent)]),
		[
			['2026-12-21', [false]],
			['2026-12-23', [true]],
		],
	);
});

test('later rounds follow the rhythm, a late chore counts from today', () => {
	const weekly = { intervalDays: 7 };
	const weeks = planWeeks(
		[
			{ ...chore('weekly', '2026-12-22T12:00:00+01:00'), ...weekly },
			{ ...chore('late-fixed', '2026-12-21T12:00:00+01:00'), ...weekly, scheduleMode: 'fixed' },
			{ ...chore('every-3-days', '2026-12-24T12:00:00+01:00'), intervalDays: 3 },
			chore('once', '2026-12-24T12:00:00+01:00'),
		],
		[],
		'Europe/Berlin',
		Date.parse('2026-12-23T12:00:00+01:00'),
	);
	assert.deepEqual(
		weeks
			.flat()
			.filter((day) => day.expected.length > 0)
			.map((day) => [day.key, day.expected.map((c) => c.id)]),
		[
			['2026-12-27', ['every-3-days']],
			['2026-12-28', ['late-fixed']],
			['2026-12-30', ['weekly', 'every-3-days']],
			['2027-01-02', ['every-3-days']],
		],
	);
});
