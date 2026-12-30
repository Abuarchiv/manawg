import assert from 'node:assert/strict';
import test from 'node:test';
import type { RecurringExpense } from '@/features/expenses/expense-types';
import { keepShares, recurringChanges } from '~/lib/recurring';

const stored: RecurringExpense = {
	id: 'r1',
	description: 'Hidden',
	category: 'housing',
	amountCents: 3000,
	currency: 'EUR',
	paidByMemberId: 'mia',
	intervalMonths: 1,
	nextDueAt: '2027-01-03T11:00:00.000Z',
	lastCreatedAt: null,
	pausedAt: null,
	splits: [
		{ debtorMemberId: 'mia', amountCents: 2000, shares: 2 },
		{ debtorMemberId: 'jonas', amountCents: 1000, shares: 1 },
	],
};

test('an edit sends only what was changed, so a replaced title never reaches the server', () => {
	const { id: _id, lastCreatedAt: _created, pausedAt: _paused, ...values } = stored;
	const reordered = { ...values, splits: [...values.splits].reverse() };
	assert.deepEqual(recurringChanges(stored, reordered), {});
	assert.deepEqual(recurringChanges(stored, { ...values, intervalMonths: 3 }), {
		intervalMonths: 3,
	});
});

test('a new amount goes with its shares, and so do shares that lost their weight', () => {
	const { id: _id, lastCreatedAt: _created, pausedAt: _paused, ...values } = stored;
	const splits = [
		{ debtorMemberId: 'mia', amountCents: 4000, shares: 2 },
		{ debtorMemberId: 'jonas', amountCents: 2000, shares: 1 },
	];
	assert.deepEqual(recurringChanges(stored, { ...values, amountCents: 6000, splits }), {
		amountCents: 6000,
		splits,
	});
	const byHand = values.splits.map(({ debtorMemberId, amountCents }) => ({
		debtorMemberId,
		amountCents,
	}));
	assert.deepEqual(recurringChanges(stored, { ...values, splits: byHand }), { splits: byHand });
});

test('a leftover cent stays where a booking left it until the amount or a weight changes', () => {
	const cent = {
		...stored,
		amountCents: 1001,
		splits: [
			{ debtorMemberId: 'mia', amountCents: 500, shares: 1 },
			{ debtorMemberId: 'jonas', amountCents: 501, shares: 1 },
		],
	};
	const again = [
		{ debtorMemberId: 'mia', amountCents: 501, shares: 1 },
		{ debtorMemberId: 'jonas', amountCents: 500, shares: 1 },
	];
	assert.equal(keepShares(cent, 1001, again), cent.splits);
	assert.equal(keepShares(cent, 1003, again), again);
	const heavier = again.map((split) => ({ ...split, shares: 2 }));
	assert.equal(keepShares(cent, 1001, heavier), heavier);
});
