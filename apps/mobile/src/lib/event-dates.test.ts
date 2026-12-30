import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { CalendarEvent } from '@/features/events/calendar-page-model';
import { dateAt, dateOf } from '~/lib/event-dates';

const event = (fields: Partial<CalendarEvent>): CalendarEvent => ({
	id: 'e',
	title: 'WG-Meeting',
	description: null,
	startsAt: '2026-12-01T18:00:00.000Z',
	endsAt: null,
	allDay: false,
	location: null,
	recurrence: null,
	...fields,
});
const now = Date.parse('2026-12-29T12:00:00Z');

// "Only this date" deletes what the sheet shows, so it has to be the date that was tapped.
test('a sheet is about the date that was tapped, otherwise about the next one', () => {
	const weekly = event({ recurrence: 'FREQ=WEEKLY' });
	const tapped = '2027-01-12T18:00:00.000Z';
	assert.equal(dateOf(weekly, tapped, now, 'Europe/Berlin').startsAt, tapped);
	assert.equal(
		dateOf(weekly, undefined, now, 'Europe/Berlin').startsAt,
		'2026-12-29T18:00:00.000Z',
	);
	const without = event({ recurrence: `FREQ=WEEKLY;EXDATE=${tapped}` });
	assert.equal(dateOf(without, tapped, now, 'Europe/Berlin').startsAt, '2026-12-29T18:00:00.000Z');
	const later = event({ recurrence: 'FREQ=WEEKLY', startsAt: '2026-12-01T19:30:00.000Z' });
	assert.equal(dateOf(later, tapped, now, 'Europe/Berlin').startsAt, '2027-01-12T19:30:00.000Z');
	assert.equal(
		dateOf(weekly, 'nonsense', now, 'Europe/Berlin').startsAt,
		'2026-12-29T18:00:00.000Z',
	);
});

// On the night the clocks change, half past four in Berlin comes twice on one day in Tokyo.
test('a date that is gone does not turn into the one beside it', (t) => {
	const { TZ } = process.env;
	process.env.TZ = 'Asia/Tokyo';
	t.after(() => {
		if (TZ === undefined) delete process.env.TZ;
		else process.env.TZ = TZ;
	});
	const gone = '2027-03-27T15:30:00.000Z';
	const daily = event({
		startsAt: '2027-03-01T15:30:00.000Z',
		recurrence: `FREQ=DAILY;EXDATE=${gone}`,
	});
	assert.equal(dateAt(daily, gone, 'Europe/Berlin'), undefined);
	assert.equal(
		dateAt(daily, '2027-03-28T14:30:00.000Z', 'Europe/Berlin')?.startsAt,
		'2027-03-28T14:30:00.000Z',
	);
});

test('what is over has no single date to delete', () => {
	const over = dateOf(event({ recurrence: 'FREQ=DAILY;COUNT=2' }), undefined, now, 'Europe/Berlin');
	assert.deepEqual([over.startsAt, over.recurring], ['2026-12-01T18:00:00.000Z', false]);
});
