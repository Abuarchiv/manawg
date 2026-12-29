import assert from 'node:assert/strict';
import { test } from 'node:test';
import { berlinDayKey } from '@/core/utils/berlin-day';
import { planDivide, planStarterChores } from './starter-plan';

const now = new Date('2026-03-27T20:00:00Z');
const days = (plan: { nextDueAt: string }[]) =>
	plan.map(({ nextDueAt }) => berlinDayKey(new Date(nextDueAt)));
const away = (memberId: string, from: string, to: string) => ({
	memberId,
	startDate: `${from}T00:00:00+01:00`,
	endDate: `${to}T23:59:59+01:00`,
});
const chore = (id: string, assignedMemberId: string | null, day: string) => ({
	id,
	assignedMemberId,
	nextDueAt: `2026-04-${day}T10:00:00Z`,
});

test('starter chores begin today, one per day across the DST change, and members take turns', () => {
	const plan = planStarterChores({
		zone: 'Europe/Berlin',
		count: 9,
		memberIds: ['a', 'b'],
		absences: [],
		now,
	});
	assert.deepEqual(days(plan).slice(0, 4), [
		'2026-03-27',
		'2026-03-28',
		'2026-03-29',
		'2026-03-30',
	]);
	assert.equal(days(plan)[7], '2026-03-27');
	assert.deepEqual(
		plan.map((entry) => entry.assignedMemberId),
		['a', 'b', 'a', 'b', 'a', 'b', 'a', 'b', 'a'],
	);
});

test('a retry continues days and turns after the chores already created', () => {
	const [first] = planStarterChores({
		zone: 'Europe/Berlin',
		count: 1,
		created: 3,
		memberIds: ['a', 'b'],
		absences: [],
		now,
	});
	assert.equal(first?.assignedMemberId, 'b');
	assert.equal(days(first ? [first] : [])[0], '2026-03-30');
});

test('whoever is away on the due day is skipped; nobody around leaves it open', () => {
	const absences = [away('b', '2026-03-28', '2026-03-28')];
	const plan = planStarterChores({
		zone: 'Europe/Berlin',
		count: 3,
		memberIds: ['a', 'b'],
		absences,
		now,
	});
	assert.deepEqual(
		plan.map((entry) => entry.assignedMemberId),
		['a', 'a', 'b'],
	);
	const [nobody] = planStarterChores({
		zone: 'Europe/Berlin',
		count: 1,
		memberIds: ['a'],
		absences: [away('a', '2026-03-01', '2026-04-30')],
		now,
	});
	assert.equal(nobody?.assignedMemberId, null);
});

test('dividing takes turns by due date and moves only what changes hands', () => {
	const chores = [chore('3', 'a', '03'), chore('1', 'a', '01'), chore('2', 'a', '02')];
	const plan = planDivide(chores, ['a', 'b'], [], 'Europe/Berlin', now.getTime());
	assert.equal(plan?.holderId, 'a');
	assert.deepEqual(
		plan?.changes.map((change) => [change.chore.id, change.assignedMemberId]),
		[['2', 'b']],
	);
});

test('nothing to divide: shared already, one member, one chore, unsent or everybody else away', () => {
	const both = [chore('1', 'a', '01'), chore('2', 'a', '02')];
	assert.equal(planDivide([...both, chore('3', 'b', '03')], ['a', 'b'], [], 'Europe/Berlin'), null);
	assert.equal(
		planDivide([...both, chore('3', null, '03')], ['a', 'b'], [], 'Europe/Berlin'),
		null,
	);
	assert.equal(planDivide(both, ['a'], [], 'Europe/Berlin'), null);
	assert.equal(planDivide(both.slice(1), ['a', 'b'], [], 'Europe/Berlin'), null);
	assert.equal(planDivide(both, ['b', 'c'], [], 'Europe/Berlin'), null);
	assert.equal(
		planDivide(
			[{ ...chore('1', 'a', '01'), unsent: true }, ...both],
			['a', 'b'],
			[],
			'Europe/Berlin',
		),
		null,
	);
	const absences = [away('b', '2026-03-01', '2026-05-30')];
	assert.equal(planDivide(both, ['a', 'b'], absences, 'Europe/Berlin', now.getTime()), null);
});
