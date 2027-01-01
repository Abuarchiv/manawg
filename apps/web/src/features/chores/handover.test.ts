import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isDueWithin, planHandover } from './handover';

const members = [
	{ id: 'me', name: 'Abu' },
	{ id: 'mina', name: 'Mina' },
	{ id: 'tom', name: 'Tom' },
];
const period = { startDate: '2027-01-30T23:00:00Z', endDate: '2027-02-02T22:59:59Z' };
const chore = (id: string, nextDueAt: string, assignedMemberId = 'me') => ({
	id,
	nextDueAt,
	assignedMemberId,
	openGapCountForAssignee: 0,
});

test('an absence covers its Berlin days, also across a month', () => {
	// The period runs from 31 January to 2 February in Berlin.
	assert.equal(isDueWithin('2027-01-30T22:59:00Z', period, 'Europe/Berlin'), false);
	assert.equal(isDueWithin('2027-01-30T23:00:00Z', period, 'Europe/Berlin'), true);
	assert.equal(isDueWithin('2027-02-02T22:00:00Z', period, 'Europe/Berlin'), true);
	assert.equal(isDueWithin('2027-02-02T23:00:00Z', period, 'Europe/Berlin'), false);
	assert.equal(isDueWithin('', period, 'Europe/Berlin'), false);
});

test('only own chores in the period are handed out, spread over the others', () => {
	const chores = [
		chore('bath', '2027-02-01T11:00:00Z'),
		chore('kitchen', '2027-01-31T11:00:00Z'),
		chore('later', '2027-02-05T11:00:00Z'),
		chore('theirs', '2027-02-01T11:00:00Z', 'mina'),
	];
	const plan = planHandover({
		zone: 'Europe/Berlin',
		chores,
		memberId: 'me',
		period,
		members,
		absences: [],
	});
	assert.deepEqual(
		plan.map((entry) => [entry.chore.id, entry.toMemberId]),
		[
			['kitchen', 'tom'],
			['bath', 'mina'],
		],
	);
});

test('whoever is away that day is skipped, and alone there is nobody to take over', () => {
	const chores = [chore('bath', '2027-02-01T11:00:00Z')];
	const away = (memberId: string) => ({ memberId, ...period });
	const plan = (absences: ReturnType<typeof away>[], who = members) =>
		planHandover({
			zone: 'Europe/Berlin',
			chores,
			memberId: 'me',
			period,
			members: who,
			absences,
		}).map((entry) => entry.toMemberId);
	assert.deepEqual(plan([away('tom')]), ['mina']);
	assert.deepEqual(plan([away('tom'), away('mina')]), []);
	assert.deepEqual(plan([], members.slice(0, 1)), []);
});
