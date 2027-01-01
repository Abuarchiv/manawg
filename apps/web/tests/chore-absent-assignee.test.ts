import assert from 'node:assert/strict';
import test from 'node:test';

const { getAbsentAssigneeChoreIds } = await import('../src/features/chores/absence.ts');

const NOW = Date.parse('2026-10-09T10:00:00.000Z');
const day = (offset: number) => new Date(NOW + offset * 86_400_000).toISOString();
// Anna is away from 12.10. to 14.10.
const absences = [
	{ memberId: 'anna', startDate: '2026-10-11T22:00:00.000Z', endDate: '2026-10-13T22:00:00.000Z' },
];

test('a chore due while the assignee is away is flagged, even when planned days ahead', () => {
	const chores = [
		{ id: 'during', assignedMemberId: 'anna', nextDueAt: day(4) },
		{ id: 'before', assignedMemberId: 'anna', nextDueAt: day(1) },
		{ id: 'other', assignedMemberId: 'ben', nextDueAt: day(4) },
		{ id: 'nobody', assignedMemberId: null, nextDueAt: day(4) },
	];
	assert.deepEqual(
		[...getAbsentAssigneeChoreIds(chores, absences, 'Europe/Berlin', NOW)],
		['during'],
	);
});

test('an overdue chore is judged by today, not by its past due day', () => {
	const chores = [{ id: 'late', assignedMemberId: 'anna', nextDueAt: day(-3) }];
	const awayToday = [{ memberId: 'anna', startDate: day(-1), endDate: day(2) }];
	assert.equal(getAbsentAssigneeChoreIds(chores, absences, 'Europe/Berlin', NOW).size, 0);
	assert.equal(getAbsentAssigneeChoreIds(chores, awayToday, 'Europe/Berlin', NOW).size, 1);
});
