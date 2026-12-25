import assert from 'node:assert/strict';
import test from 'node:test';
import { computeNetBalances } from '@/features/expenses/debt-reduction';
import { offsetShareIds } from './share-offset';

const members = ['jonas', 'mina', 'leo'].map((id) => ({ id, name: id, color: null }));
const expense = (paidByMemberId: string, shares: Record<string, number>, currency = 'EUR') => ({
	paidByMemberId,
	currency,
	splits: Object.entries(shares).map(([debtorMemberId, amountCents]) => ({
		id: `${paidByMemberId}<${debtorMemberId}`,
		debtorMemberId,
		amountCents,
		settledAt: null as string | null,
	})),
});
const offset = (...expenses: ReturnType<typeof expense>[]) => [
	...offsetShareIds(
		expenses,
		computeNetBalances(expenses, members).map(({ cents, ...rest }) => ({
			...rest,
			balanceCents: cents,
		})),
	),
];

test('a share can be marked as paid while the debtor still owes it in total', () => {
	assert.deepEqual(offset(expense('jonas', { jonas: 500, mina: 500 })), []);
});

test('a share that is larger than what is left after offsetting is offset', () => {
	// Mina owes Jonas 5 € and gets 3 € from him: 2 € are left of the 5 € share.
	assert.deepEqual(offset(expense('jonas', { mina: 500 }), expense('mina', { jonas: 300 })), [
		'jonas<mina',
		'mina<jonas',
	]);
});

test('a payer who owes others as much gets nothing for the share', () => {
	// Mina still owes 5 €, but to Leo: what Jonas would get from her he owes on.
	assert.deepEqual(offset(expense('jonas', { mina: 500 }), expense('leo', { jonas: 500 })), [
		'jonas<mina',
		'leo<jonas',
	]);
});

test('currencies are not offset against each other', () => {
	assert.deepEqual(
		offset(expense('jonas', { mina: 500 }, 'chf'), expense('mina', { jonas: 500 })),
		[],
	);
});
