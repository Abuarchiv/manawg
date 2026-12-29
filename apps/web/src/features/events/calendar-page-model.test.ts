import assert from 'node:assert/strict';
import test from 'node:test';
import { buildChoreOccurrences, type ChoreSummary } from './calendar-page-model';

const chore = (id: string, nextDueAt: string): ChoreSummary => ({
	id,
	title: `Chore ${id}`,
	nextDueAt,
});

test('chore occurrences keep both days of the range and are sorted by due time', () => {
	const occurrences = buildChoreOccurrences(
		[
			chore('after', '2026-11-01T11:00:00.000Z'),
			chore('to', '2026-10-31T11:00:00.000Z'),
			chore('before', '2026-09-30T10:00:00.000Z'),
			chore('from', '2026-10-01T10:00:00.000Z'),
		],
		new Date(2026, 9, 1),
		new Date(2026, 9, 31, 23, 59),
		'Europe/Berlin',
	);
	assert.deepEqual(
		occurrences.map((occurrence) => occurrence.choreId),
		['from', 'to'],
	);
});

test('a chore keeps the date of the flat on a device in any zone', () => {
	// 31 December in Kiritimati (UTC+14), still the 30th in the Americas and in UTC.
	const [occurrence] = buildChoreOccurrences(
		[chore('c', '2026-12-30T12:00:00.000Z')],
		new Date(2026, 11, 1),
		new Date(2026, 11, 31, 23, 59),
		'Pacific/Kiritimati',
	);
	assert.deepEqual(occurrence?.day, new Date(2026, 11, 31));
});
