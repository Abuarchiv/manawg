import assert from 'node:assert/strict';
import test from 'node:test';
import { expandRecurrence } from './event-recurrence';
import { parseRecurrenceRule } from './event-recurrence-rule';
import { ruleInZone, withShiftedExclusions } from './recurrence-shift';

test('moving a series start moves its removed occurrences by the same wall-time change', () => {
	// Weekly 10:00 Berlin, excluded April 10 (CEST); the series moves from March 27 to April 3.
	const rule = 'FREQ=WEEKLY;EXDATE=2026-04-10T08:00:00.000Z';
	const moved = parseRecurrenceRule(
		withShiftedExclusions(
			rule,
			'2026-03-27T09:00:00.000Z',
			'2026-04-03T08:00:00.000Z',
			false,
			'Europe/Berlin',
		),
	);
	assert.deepEqual(moved?.exdates, ['2026-04-17T08:00:00.000Z']);
	const later = parseRecurrenceRule(
		withShiftedExclusions(
			rule,
			'2026-04-03T08:00:00.000Z',
			'2026-04-03T09:00:00.000Z',
			false,
			'Europe/Berlin',
		),
	);
	assert.deepEqual(later?.exdates, ['2026-04-10T09:00:00.000Z']);
	const allDay = parseRecurrenceRule(
		withShiftedExclusions(
			'FREQ=DAILY;EXDATE=2026-04-10T00:00:00.000Z',
			'2026-04-01T00:00:00.000Z',
			'2026-04-03T00:00:00.000Z',
			true,
			'Europe/Berlin',
		),
	);
	assert.deepEqual(allDay?.exdates, ['2026-04-12T00:00:00.000Z']);
	assert.equal(
		withShiftedExclusions(
			'FREQ=DAILY',
			'2026-04-01T08:00:00.000Z',
			'2026-04-02T08:00:00.000Z',
			false,
			'Europe/Berlin',
		),
		'FREQ=DAILY',
	);
});

test('switching between timed and all-day keeps each exception on its calendar day', () => {
	// A summer 10:00 Berlin series with a winter (CET) exception becomes all-day, and back.
	const timed = 'FREQ=WEEKLY;EXDATE=2026-12-04T09:00:00.000Z';
	const toAllDay = parseRecurrenceRule(
		withShiftedExclusions(
			timed,
			'2026-06-05T08:00:00.000Z',
			'2026-06-05T00:00:00.000Z',
			true,
			'Europe/Berlin',
			false,
		),
	);
	assert.deepEqual(toAllDay?.exdates, ['2026-12-04T00:00:00.000Z']);
	const toTimed = parseRecurrenceRule(
		withShiftedExclusions(
			'FREQ=WEEKLY;EXDATE=2026-12-04T00:00:00.000Z',
			'2026-06-05T00:00:00.000Z',
			'2026-06-05T08:00:00.000Z',
			false,
			'Europe/Berlin',
			true,
		),
	);
	assert.deepEqual(toTimed?.exdates, ['2026-12-04T09:00:00.000Z']);
});

function shifted(rule: string, from: string, to: string, allDay = false) {
	return parseRecurrenceRule(withShiftedExclusions(rule, from, to, allDay, 'Europe/Berlin'))
		?.exdates;
}

test('monthly and yearly exceptions follow their occurrence when the start moves', () => {
	// Monthly 15th, 4th occurrence (April) cancelled; start moves one month later.
	assert.deepEqual(
		shifted(
			'FREQ=MONTHLY;EXDATE=2026-04-15T17:00:00.000Z',
			'2026-01-15T18:00:00.000Z',
			'2026-02-15T18:00:00.000Z',
		),
		['2026-05-15T17:00:00.000Z'],
	);
	// Month-end clamp: 31 Jan -> 30 Jan keeps the cancelled 28 Feb occurrence cancelled.
	assert.deepEqual(
		shifted(
			'FREQ=MONTHLY;EXDATE=2026-02-28T18:00:00.000Z',
			'2026-01-31T18:00:00.000Z',
			'2026-01-30T18:00:00.000Z',
		),
		['2026-02-28T18:00:00.000Z'],
	);
	// Yearly across a leap year.
	assert.deepEqual(
		shifted(
			'FREQ=YEARLY;EXDATE=2028-01-15T18:00:00.000Z',
			'2026-01-15T18:00:00.000Z',
			'2026-03-15T18:00:00.000Z',
		),
		['2028-03-15T18:00:00.000Z'],
	);
	// All-day monthly.
	assert.deepEqual(
		shifted(
			'FREQ=MONTHLY;EXDATE=2026-04-15T00:00:00.000Z',
			'2026-01-15T00:00:00.000Z',
			'2026-02-15T00:00:00.000Z',
			true,
		),
		['2026-05-15T00:00:00.000Z'],
	);
});

/** Starts of a series between two days in the zone. */
function starts(startsAt: string, recurrence: string, zone: string): string[] {
	const event = {
		id: 'series',
		title: 'Plenum',
		description: null,
		startsAt,
		endsAt: null,
		allDay: false,
		location: null,
		recurrence,
	};
	return expandRecurrence(event, '2026-01-01T00:00:00Z', '2028-01-01T00:00:00Z', zone).map(
		(occurrence) => occurrence.startsAt,
	);
}

test('a series keeps its removed and last dates when the flat changes its time zone', () => {
	// 19:00 and 01:30 in Berlin, a month end, and starts that are another day in the other zone.
	const anchors = [
		'2026-02-02T18:00:00.000Z',
		'2026-06-30T23:30:00.000Z',
		'2026-01-31T04:30:00.000Z',
		'2026-02-28T23:15:30.000Z',
	];
	const zones = ['Asia/Kolkata', 'America/New_York', 'Asia/Tokyo', 'Pacific/Kiritimati'];
	for (const startsAt of anchors) {
		for (const freq of ['DAILY', 'WEEKLY', 'WEEKLY;INTERVAL=2', 'MONTHLY']) {
			const all = starts(startsAt, `FREQ=${freq}`, 'Europe/Berlin');
			const until = new Date(Date.parse(all[11] ?? '') + 60_000).toISOString();
			const rule = `FREQ=${freq};UNTIL=${until};EXDATE=${all[2]},${all[9]}`;
			assert.equal(starts(startsAt, rule, 'Europe/Berlin').length, 10);
			for (const zone of zones) {
				const plain = starts(startsAt, `FREQ=${freq}`, zone);
				const moved = ruleInZone(rule, new Date(startsAt), 'Europe/Berlin', zone);
				assert.deepEqual(
					starts(startsAt, moved, zone),
					plain.filter((_, index) => index < 12 && index !== 2 && index !== 9),
					`${startsAt} ${freq} ${zone}`,
				);
			}
		}
	}
});

test('the weekdays of a series follow its start into another time zone', () => {
	// Monday and Thursday 19:00 in Berlin are the next days at 03:00 in Tokyo.
	const moved = ruleInZone(
		'FREQ=WEEKLY;BYDAY=MO,TH',
		new Date('2026-02-02T18:00:00.000Z'),
		'Europe/Berlin',
		'Asia/Tokyo',
	);
	assert.equal(moved, 'FREQ=WEEKLY;BYDAY=TU,FR');
	assert.deepEqual(starts('2026-02-02T18:00:00.000Z', moved, 'Asia/Tokyo').slice(0, 3), [
		'2026-02-02T18:00:00.000Z',
		'2026-02-05T18:00:00.000Z',
		'2026-02-09T18:00:00.000Z',
	]);
});
