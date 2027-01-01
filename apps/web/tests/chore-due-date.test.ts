import assert from 'node:assert/strict';
import test, { mock } from 'node:test';

const { dueAtForDay, dueDayKey, formDueAt } = await import(
	'../src/features/chores/chore-due-date.ts'
);
const { formatDay } = await import('../src/features/chores/components/chore-dates.ts');

test('a new chore due on a picked day is due at noon Berlin time', () => {
	assert.equal(dueAtForDay('2026-10-12', 'Europe/Berlin'), '2026-10-12T10:00:00.000Z');
	assert.equal(dueAtForDay('2026-01-12', 'Europe/Berlin'), '2026-01-12T11:00:00.000Z');
});

test('editing keeps the wall time of the previous due date across DST', () => {
	// 18:30 Berlin in summer time, moved into winter time.
	assert.equal(
		dueAtForDay('2026-11-02', 'Europe/Berlin', '2026-10-05T16:30:00.000Z'),
		'2026-11-02T17:30:00.000Z',
	);
});

test('a wall time inside the spring-forward gap lands an hour later', () => {
	// 02:30 Berlin on 2026-03-25 (CET), moved to 2026-03-29 where 02:00-03:00 does not exist.
	assert.equal(
		dueAtForDay('2026-03-29', 'Europe/Berlin', '2026-03-25T01:30:00.000Z'),
		'2026-03-29T01:30:00.000Z',
	);
});

test('invalid day keys are rejected instead of throwing', () => {
	assert.equal(dueAtForDay('', 'Europe/Berlin'), null);
	assert.equal(dueAtForDay('12.10.2026', 'Europe/Berlin'), null);
});

test('dueDayKey shows the Berlin day, not the UTC day', () => {
	assert.equal(dueDayKey('2026-10-05T22:30:00.000Z', 'Europe/Berlin'), '2026-10-06');
	assert.equal(dueDayKey('kaputt', 'Europe/Berlin'), '');
});

const { diffChoreEdit } = await import('../src/features/chores/chore-edit.ts');

const stored = {
	id: 'c1',
	title: 'Bad putzen',
	intervalDays: 7,
	recurrenceType: 'days' as const,
	nextDueAt: '2026-10-05T16:30:00.000Z',
	assignedMemberId: 'anna' as string | null,
	lastCompletedAt: null,
	lastCompletedByName: null,
	openGapCountForAssignee: 0,
};
const untouched = {
	title: 'Bad putzen',
	assigned: 'anna',
	dueDay: '2026-10-05',
	interval: 7,
	recurrenceType: 'days' as const,
	scheduleMode: 'floating' as const,
	notes: '',
	effort: 1,
};

test('an untouched edit form changes nothing', () => {
	assert.deepEqual(diffChoreEdit(stored, untouched, 'Europe/Berlin'), {});
});

test('schedule, effort and notes are sent only when changed, an emptied note clears it', () => {
	assert.deepEqual(
		diffChoreEdit(
			stored,
			{
				...untouched,
				scheduleMode: 'fixed',
				effort: 3,
				notes: ' Toilet, sink ',
			},
			'Europe/Berlin',
		),
		{ scheduleMode: 'fixed', effort: 3, notes: 'Toilet, sink' },
	);
	const noted = { ...stored, notes: 'Toilet' };
	assert.deepEqual(diffChoreEdit(noted, { ...untouched, notes: 'Toilet' }, 'Europe/Berlin'), {});
	assert.deepEqual(diffChoreEdit(noted, { ...untouched, notes: '  ' }, 'Europe/Berlin'), {
		notes: null,
	});
});

test('only changed fields are sent, the due day keeps the usual hour', () => {
	assert.deepEqual(
		diffChoreEdit(
			stored,
			{ ...untouched, title: '  Bad wischen ', dueDay: '2026-10-06' },
			'Europe/Berlin',
		),
		{ title: 'Bad wischen', nextDueAt: '2026-10-06T16:30:00.000Z' },
	);
});

test('clearing the assignee and changing the rhythm are sent together with their unit', () => {
	assert.deepEqual(
		diffChoreEdit(
			stored,
			{ ...untouched, assigned: '', interval: 1, recurrenceType: 'months' },
			'Europe/Berlin',
		),
		{ assignedMemberId: null, intervalDays: 1, recurrenceType: 'months' },
	);
});

test('changing only the unit sends the interval together with the new unit', () => {
	assert.deepEqual(
		diffChoreEdit(stored, { ...untouched, recurrenceType: 'months' }, 'Europe/Berlin'),
		{
			intervalDays: 7,
			recurrenceType: 'months',
		},
	);
});

test('changing only the interval sends the unchanged unit along', () => {
	assert.deepEqual(diffChoreEdit(stored, { ...untouched, interval: 3 }, 'Europe/Berlin'), {
		intervalDays: 3,
		recurrenceType: 'days',
	});
});

test('an empty or blank title is never sent', () => {
	assert.deepEqual(diffChoreEdit(stored, { ...untouched, title: '' }, 'Europe/Berlin'), {});
	assert.deepEqual(diffChoreEdit(stored, { ...untouched, title: '   ' }, 'Europe/Berlin'), {});
});

test('an unassigned chore stays untouched until someone is picked', () => {
	const unassigned = { ...stored, assignedMemberId: null };
	assert.deepEqual(diffChoreEdit(unassigned, { ...untouched, assigned: '' }, 'Europe/Berlin'), {});
	assert.deepEqual(diffChoreEdit(unassigned, { ...untouched, assigned: 'ben' }, 'Europe/Berlin'), {
		assignedMemberId: 'ben',
	});
});

test('a form without a day falls due one interval from now', () => {
	const now = new Date('2026-12-23T12:00:00+01:00');
	const form = { dueDay: '', interval: 7, recurrenceType: 'days' as const };
	assert.equal(
		dueDayKey(formDueAt(form, 'Europe/Berlin', now).toISOString(), 'Europe/Berlin'),
		'2026-12-30',
	);
	assert.equal(
		dueDayKey(
			formDueAt({ ...form, dueDay: '2027-01-04' }, 'Europe/Berlin', now).toISOString(),
			'Europe/Berlin',
		),
		'2027-01-04',
	);
});

test('a day reads the same from the server and from Safari', (t) => {
	t.mock.timers.enable({ apis: ['Date'], now: Date.parse('2026-12-31T12:00:00Z') });
	const day = (iso: string, locale: 'de' | 'en' | 'fr') =>
		formatDay(iso, locale, 'Europe/Berlin', { weekday: 'short', day: 'numeric', month: 'short' });
	assert.equal(day('2026-09-15T12:00:00Z', 'en'), 'Tue 15 Sep');
	// What Safari's data gives for the same options.
	const safari = mock.getter(Intl.DateTimeFormat.prototype, 'format', () => () => 'Do. 31. Dez.');
	assert.equal(day('2026-12-31T12:00:00Z', 'de'), 'Do., 31. Dez.');
	safari.mock.restore();
	assert.equal(day('2026-12-31T12:00:00Z', 'de'), 'Do., 31. Dez.');
	assert.equal(day('2026-12-31T12:00:00Z', 'fr'), 'jeu. 31 déc.');
	// A yearly chore done today must not seem due today.
	assert.equal(day('2027-12-31T12:00:00Z', 'en'), 'Fri, 31 Dec 2027');
});
