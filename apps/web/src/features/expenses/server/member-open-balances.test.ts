import assert from 'node:assert/strict';
import { mock, test } from 'node:test';
import { queryFake } from '../../../../tests/support/query-fake';

// The move-out mail has to name the payments the app shows. Jonas owes Mina and Mina owes Leo the
// same amount: the app settles that with one payment from Jonas to Leo, so Mina owes nothing.
const roster = [
	{ id: 'jonas', name: 'Jonas', color: null },
	{ id: 'mina', name: 'Mina', color: null },
	{ id: 'leo', name: 'Leo', color: null },
];
const fake = queryFake([roster, roster, roster]);
mock.module('@/core/db', { namedExports: { db: fake.tx, wgMembers: {} } });
const expense = (paidByMemberId: string, debtorMemberId: string) => ({
	paidByMemberId,
	currency: 'EUR',
	occurredAt: '2027-03-01T11:00:00.000Z',
	splits: [{ debtorMemberId, amountCents: 1000, settledAt: null }],
});
mock.module('./expense-ledger', {
	namedExports: {
		loadExpensesWithSplits: async () => [expense('mina', 'jonas'), expense('leo', 'mina')],
	},
});
mock.module('./expense-payments', {
	namedExports: { loadCompletedExpensePayments: async () => [] },
});
const { loadMemberOpenBalances } = await import('./member-open-balances');

test('a member in the middle of a chain owes nothing, as the app shows', async () => {
	assert.deepEqual(await loadMemberOpenBalances('wg-1', 'mina'), []);
});

test('the ends of the chain settle with each other', async () => {
	const open = { amount_cents: 1000, currency: 'EUR' };
	assert.deepEqual(await loadMemberOpenBalances('wg-1', 'jonas'), [
		{ member_id: 'leo', name: 'Leo', ...open, direction: 'owes' },
	]);
	assert.deepEqual(await loadMemberOpenBalances('wg-1', 'leo'), [
		{ member_id: 'jonas', name: 'Jonas', ...open, direction: 'owed' },
	]);
});
