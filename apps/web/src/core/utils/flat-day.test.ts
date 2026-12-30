import assert from 'node:assert/strict';
import test from 'node:test';
import {
	calendarDayDistance,
	dayKeyOf,
	endOfDay,
	instantAtWallTime,
	instantAtWallTimeOrAfterGap,
	instantOfDay,
	moveWallTime,
	nextDayStart,
	prevDayStart,
	startOfDay,
	toDayKey,
} from './flat-day';

const ZONES = [
	'Europe/Berlin',
	'America/New_York',
	'America/Los_Angeles',
	'America/Santiago',
	'America/Havana',
	'America/St_Johns',
	'Africa/Cairo',
	'Asia/Beirut',
	'Asia/Kolkata',
	'Asia/Kathmandu',
	'Asia/Tokyo',
	'Australia/Lord_Howe',
	'Pacific/Auckland',
	'Pacific/Chatham',
	'Pacific/Kiritimati',
	'Pacific/Pago_Pago',
];

test('the days of a year follow each other without a gap in every zone', () => {
	for (const zone of ZONES) {
		let start = startOfDay(new Date('2026-01-01T12:00:00Z'), zone);
		for (let count = 0; count < 366; count += 1) {
			const key = dayKeyOf(start, zone);
			const next = nextDayStart(start, zone);
			const tomorrow = new Date(Date.parse(`${key}T00:00:00Z`) + 86_400_000);
			assert.equal(dayKeyOf(next, zone), tomorrow.toISOString().slice(0, 10), `${zone} ${key}`);
			assert.equal(dayKeyOf(new Date(next.getTime() - 1), zone), key, `${zone} ${key}`);
			assert.equal(endOfDay(start, zone).getTime(), next.getTime() - 1);
			assert.equal(prevDayStart(next, zone).getTime(), start.getTime());
			assert.equal(calendarDayDistance(start, next, zone), 1);
			const inside = instantOfDay(key, zone);
			assert.ok(inside, `${zone} ${key}`);
			assert.equal(dayKeyOf(inside, zone), key);
			assert.equal(inside.toISOString().slice(0, 10), key, zone);
			start = next;
		}
	}
});

test('wall times resolve through clock changes', () => {
	const iso = (day: string, minutes: number, zone: string) =>
		instantAtWallTime(day, minutes, zone)?.toISOString();
	assert.equal(iso('2026-03-29', 150, 'Europe/Berlin'), undefined);
	assert.equal(
		instantAtWallTimeOrAfterGap('2026-03-29', 150, 'Europe/Berlin')?.toISOString(),
		'2026-03-29T01:30:00.000Z',
	);
	assert.equal(iso('2026-10-25', 150, 'Europe/Berlin'), '2026-10-25T01:30:00.000Z');
	assert.equal(iso('2026-07-01', 540, 'America/New_York'), '2026-07-01T13:00:00.000Z');
	assert.equal(iso('2026-07-01', 540, 'Asia/Kolkata'), '2026-07-01T03:30:00.000Z');
	assert.equal(iso('2026-07-01', 0, 'Asia/Tokyo'), '2026-06-30T15:00:00.000Z');
});

test('in the evening in New York it is not yet the next day', () => {
	const evening = new Date('2026-07-02T01:00:00Z');
	assert.equal(dayKeyOf(evening, 'America/New_York'), '2026-07-01');
	assert.equal(dayKeyOf(evening, 'Europe/Berlin'), '2026-07-02');
});

test('calendar day distance counts Berlin date changes, not 24h spans', () => {
	const morning = new Date('2026-10-05T06:00:00.000Z');
	assert.equal(
		calendarDayDistance(morning, new Date('2026-10-05T20:00:00.000Z'), 'Europe/Berlin'),
		0,
	);
	// 00:30 Berlin on the 6th is still the 5th in UTC.
	assert.equal(
		calendarDayDistance(morning, new Date('2026-10-05T22:30:00.000Z'), 'Europe/Berlin'),
		1,
	);
	assert.equal(
		calendarDayDistance(morning, new Date('2026-10-04T21:00:00.000Z'), 'Europe/Berlin'),
		-1,
	);
});

test('calendar day distance stays whole across both DST switches', () => {
	assert.equal(
		calendarDayDistance(
			new Date('2026-03-28T12:00:00.000Z'),
			new Date('2026-03-30T12:00:00.000Z'),
			'Europe/Berlin',
		),
		2,
	);
	assert.equal(
		calendarDayDistance(
			new Date('2026-10-24T12:00:00.000Z'),
			new Date('2026-10-26T12:00:00.000Z'),
			'Europe/Berlin',
		),
		2,
	);
});

test('stored absence instants map back to their Berlin day, day keys pass through', () => {
	// Berlin midnight is 22:00Z (summer) / 23:00Z (winter) of the previous UTC day.
	assert.equal(toDayKey('2026-07-14T22:00:00.000Z', 'Europe/Berlin'), '2026-07-15');
	assert.equal(toDayKey('2026-12-14T23:00:00.000Z', 'Europe/Berlin'), '2026-12-15');
	assert.equal(toDayKey('2026-07-20T21:59:59.999Z', 'Europe/Berlin'), '2026-07-20');
	assert.equal(toDayKey('2026-12-20T22:59:59.999Z', 'Europe/Berlin'), '2026-12-20');
	assert.equal(toDayKey('2026-07-15', 'Europe/Berlin'), '2026-07-15');
	assert.equal(toDayKey('not a date', 'Europe/Berlin'), '');
});

test('a flat that moves keeps the clock time of its chores', () => {
	const moved = (iso: string, from: string, to: string) =>
		moveWallTime(new Date(iso), from, to).toISOString();
	// 00:00 and 20:00 in Berlin become 00:00 and 20:00 in New York.
	assert.equal(
		moved('2026-07-14T22:00:00.000Z', 'Europe/Berlin', 'America/New_York'),
		'2026-07-15T04:00:00.000Z',
	);
	assert.equal(
		moved('2026-07-15T18:00:00.000Z', 'Europe/Berlin', 'America/New_York'),
		'2026-07-16T00:00:00.000Z',
	);
	assert.equal(
		moved('2026-07-20T21:59:59.999Z', 'Europe/Berlin', 'Asia/Tokyo'),
		'2026-07-20T14:59:59.999Z',
	);
});
