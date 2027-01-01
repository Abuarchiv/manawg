// Chores: Berlin-day status, recurring-advance retry and fairness.
// Why: Cache and retry paths must not resurrect removed state.

import assert from 'node:assert/strict';
import test, { describe } from 'node:test';
import * as offlineClient from '../src/core/offline/offline-client';
import { buildChoreFairness } from '../src/features/chores/chore-fairness';
import {
	getChoreStatus,
	groupChoresForPlan,
	needsSomeone,
} from '../src/features/chores/chore-status';

describe('chore status', () => {
	test('uses Berlin calendar days instead of rounding elapsed hours', () => {
		const now = Date.parse('2026-09-05T15:30:00+02:00');

		assert.partialDeepStrictEqual(
			getChoreStatus('2026-09-06T00:10:00+02:00', 'Europe/Berlin', now),
			{
				state: 'planned',
				label: { key: 'chores.status.tomorrow' },
			},
		);
		assert.partialDeepStrictEqual(
			getChoreStatus('2026-09-04T00:10:00+02:00', 'Europe/Berlin', now),
			{
				state: 'overdue',
				overdueDays: 1,
				label: { key: 'chores.status.overdue', values: { days: 1 } },
			},
		);
	});

	test('escalates a chore from its second overdue day', () => {
		const now = Date.parse('2026-09-05T12:00:00+02:00');

		assert.equal(
			getChoreStatus('2026-09-04T12:00:00+02:00', 'Europe/Berlin', now).escalated,
			false,
		);
		assert.equal(getChoreStatus('2026-09-03T12:00:00+02:00', 'Europe/Berlin', now).escalated, true);
	});

	test('groups chores by the calendar-day thresholds of the plan', () => {
		const now = Date.parse('2026-09-05T12:00:00+02:00');
		const chore = (id: string, assignedMemberId: string, nextDueAt: string) => ({
			id,
			assignedMemberId,
			nextDueAt,
		});
		const groups = groupChoresForPlan(
			[
				chore('other-today', 'other', '2026-09-05T09:00:00+02:00'),
				chore('own-today', 'me', '2026-09-05T18:00:00+02:00'),
				chore('own-tomorrow', 'me', '2026-09-06T12:00:00+02:00'),
				chore('other-in-7', 'other', '2026-09-12T12:00:00+02:00'),
				chore('other-in-8', 'other', '2026-09-13T12:00:00+02:00'),
				chore('other-invalid', 'other', 'not-a-date'),
			],
			'me',
			'Europe/Berlin',
			now,
		);

		assert.deepEqual(
			groups.map((group) => [group.key, group.chores.map((c) => c.id)]),
			[
				['today', ['own-today', 'other-today']],
				['next', ['own-tomorrow', 'other-in-7', 'other-in-8', 'other-invalid']],
			],
		);
	});
});

describe('chore recurring retry and fairness', () => {
	const NOW = Date.parse('2026-09-19T12:00:00.000Z');

	test('retries a recurring advance carried by an expense action', () => {
		const retry = offlineClient.createRecurringAdvanceRetry(
			{
				id: 'queued-recurring',
				type: 'expense.create',
				shareCode: 'WGCODE',
				memberId: 'member-1',
				createdAt: new Date(NOW).toISOString(),
				payload: {
					recurringExpenseId: 'recurring-1',
					expectedRecurringNextDueAt: '2026-10-01T00:00:00.000Z',
				},
			},
			NOW,
		);

		assert.partialDeepStrictEqual(retry, {
			type: 'recurring.advance',
			payload: {
				recurringExpenseId: 'recurring-1',
				expectedRecurringNextDueAt: '2026-10-01T00:00:00.000Z',
			},
		});
	});

	test('uses the API-repeated open-gap total once for an assignee', () => {
		const fairness = buildChoreFairness({
			timeZone: 'Europe/Berlin',
			members: [{ id: 'member-1', name: 'Abu' }],
			chores: [
				{
					assignedMemberId: 'member-1',
					openGapCountForAssignee: 2,
					nextDueAt: '2026-09-20T12:00:00.000Z',
				},
				{
					assignedMemberId: 'member-1',
					openGapCountForAssignee: 2,
					nextDueAt: '2026-09-20T12:00:00.000Z',
				},
			],
			now: NOW,
		});

		assert.partialDeepStrictEqual(fairness.rows[0], { openGapCount: 2, score: 10 });
	});
});

test("a flatmate's overdue chore is listed as still open, not as upcoming", () => {
	const now = Date.parse('2026-09-05T12:00:00+02:00');
	const groups = groupChoresForPlan(
		[{ id: 'c1', assignedMemberId: 'other', nextDueAt: '2026-09-04T12:00:00+02:00' }],
		'me',
		'Europe/Berlin',
		now,
	);
	assert.deepEqual(
		groups.map((g) => g.key),
		['overdue'],
	);
});

test('a chore that was just done keeps its place among those of the same day', () => {
	const now = Date.parse('2026-09-05T12:00:00+02:00');
	const chore = (id: string, createdAt: string) => ({
		id,
		createdAt,
		assignedMemberId: 'me',
		nextDueAt: '2026-09-05T12:00:00+02:00',
	});
	const [first, second] = [chore('z', '2026-01-01'), chore('a', '2026-01-02')];
	// The plan puts a finished chore back at the end of its list.
	assert.deepEqual(groupChoresForPlan([second, first], 'me', 'Europe/Berlin', now)[0]?.chores, [
		first,
		second,
	]);
});

test('a chore is offered to the others when nobody is on it', () => {
	const now = Date.parse('2026-09-05T12:00:00+02:00');
	const planned = { assignedMemberId: 'other', nextDueAt: '2026-09-06T12:00:00+02:00' };
	const late = { ...planned, nextDueAt: '2026-09-04T12:00:00+02:00' };
	assert.equal(needsSomeone(planned, 'me', 'Europe/Berlin', now), false);
	assert.equal(needsSomeone(late, 'me', 'Europe/Berlin', now), true);
	assert.equal(
		needsSomeone({ ...planned, assigneeAbsent: true }, 'me', 'Europe/Berlin', now),
		true,
	);
	assert.equal(
		needsSomeone({ ...planned, assignedMemberId: null }, 'me', 'Europe/Berlin', now),
		true,
	);
	assert.equal(
		needsSomeone({ ...late, assignedMemberId: 'me' }, 'me', 'Europe/Berlin', now),
		false,
	);
});
