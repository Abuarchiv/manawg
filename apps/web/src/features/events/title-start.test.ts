import assert from 'node:assert/strict';
import test from 'node:test';
import { editedStart, type StartLock, startFromTitle } from './title-start';

// A Monday.
const now = new Date(2026, 11, 28, 10);
const BASE = '2026-12-28T11:00';
const FREE: StartLock = { day: false, time: false };

type Values = Parameters<typeof startFromTitle>[1];

const read = (title: string, values: Partial<Values> = {}, locked = FREE) =>
	startFromTitle(title, { startsAt: BASE, endsAt: '', allDay: false, ...values }, locked, now, 'de')
		?.startsAt ?? null;

test('lays the day and time of the title over the start', () => {
	const saturday = 'Grillen Samstag 19 Uhr';
	assert.equal(read(saturday), '2027-01-02T19:00');
	assert.equal(read('Kino 20 Uhr', { startsAt: '2027-01-05T19:00' }), '2027-01-05T20:00');
	assert.equal(read('Geburtstag Mia 3.4.'), '2027-04-03T19:00');
	assert.equal(read('Geburtstag Mia 3.4.', { allDay: true }), '2027-04-03T11:00');
	assert.equal(read('WG-Essen'), null);
	assert.equal(read('Treffen heute'), null);
	assert.equal(read('Kino 20 Uhr', { allDay: true }), null);
});

test('never replaces what the user has set', () => {
	const saturday = 'Grillen Samstag 19 Uhr';
	assert.equal(read(saturday, {}, { day: true, time: false }), '2026-12-28T19:00');
	assert.equal(read(saturday, {}, { day: false, time: true }), '2027-01-02T11:00');
	assert.equal(read(saturday, {}, { day: true, time: true }), null);
	assert.equal(read(saturday, { endsAt: '2026-12-28T12:00' }), null);
	assert.equal(read(saturday, { startsAt: '' }), null);
});

test('tells a time of the title from a suggested one', () => {
	const values = { startsAt: BASE, endsAt: '', allDay: false };
	assert.equal(startFromTitle('Grillen Samstag 19 Uhr', values, FREE, now, 'de')?.titleTime, true);
	assert.equal(startFromTitle('Grillen Samstag', values, FREE, now, 'de')?.titleTime, false);
});

test('a change by hand locks what was changed', () => {
	const shown = '2027-01-02T19:00';
	assert.deepEqual(editedStart(BASE, shown, '2027-01-02T18:00', FREE), {
		startsAt: '2026-12-28T18:00',
		locked: { day: false, time: true },
	});
	assert.deepEqual(editedStart(BASE, shown, '2027-01-03T19:00', FREE), {
		startsAt: '2027-01-03T19:00',
		locked: { day: true, time: false },
	});
	assert.deepEqual(editedStart(BASE, shown, shown, FREE), { startsAt: BASE, locked: FREE });
});

test('another day keeps the time of the title', () => {
	// What tapping Sunday hands on: the new day with the time that is shown.
	const values = { startsAt: BASE, endsAt: '', allDay: false };
	const title = 'Dinner Saturday 7pm';
	const shown = startFromTitle(title, values, FREE, now, 'en');
	assert.equal(shown?.startsAt, '2027-01-02T19:00');
	const edited = editedStart(BASE, '2027-01-02T19:00', '2027-01-03T19:00', FREE);
	const after = startFromTitle(
		title,
		{ ...values, startsAt: edited.startsAt },
		edited.locked,
		now,
		'en',
	);
	assert.equal(after?.startsAt ?? edited.startsAt, '2027-01-03T19:00');
});
