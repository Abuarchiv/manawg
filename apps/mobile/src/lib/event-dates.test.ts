import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { CalendarEvent } from '@/features/events/calendar-page-model';
import { dateOf } from '~/lib/event-dates';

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
	assert.equal(dateOf(weekly, tapped, now).startsAt, tapped);
	assert.equal(dateOf(weekly, undefined, now).startsAt, '2026-12-29T18:00:00.000Z');
	const without = event({ recurrence: `FREQ=WEEKLY;EXDATE=${tapped}` });
	assert.equal(dateOf(without, tapped, now).startsAt, '2026-12-29T18:00:00.000Z');
	const later = event({ recurrence: 'FREQ=WEEKLY', startsAt: '2026-12-01T19:30:00.000Z' });
	assert.equal(dateOf(later, tapped, now).startsAt, '2027-01-12T19:30:00.000Z');
	assert.equal(dateOf(weekly, 'nonsense', now).startsAt, '2026-12-29T18:00:00.000Z');
});

test('what is over has no single date to delete', () => {
	const over = dateOf(event({ recurrence: 'FREQ=DAILY;COUNT=2' }), undefined, now);
	assert.deepEqual([over.startsAt, over.recurring], ['2026-12-01T18:00:00.000Z', false]);
});
