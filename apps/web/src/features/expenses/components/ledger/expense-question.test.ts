import assert from 'node:assert/strict';
import test from 'node:test';
import type { Expense, ExpenseSplit } from '@/features/expenses/expense-types';

const { followShare, paidSince } = await import('./expense-question');

const share = (id: string, amountCents: number, settledAt: string | null = null) =>
	({ id, debtorMemberId: 'mina', amountCents, settledAt }) as ExpenseSplit;
const expense = (...splits: ExpenseSplit[]) => ({ id: 'pizza', splits }) as Expense;

const asked = share('old', 1000);
const question = { kind: 'settle', expense: expense(asked), split: asked } as const;

test('the question takes over the share an edit has replaced', () => {
	const edited = expense(share('new', 1250));
	assert.deepEqual(followShare(question, [edited]), {
		kind: 'settle',
		expense: edited,
		split: edited.splits[0],
	});
});

test('the question ends once the share is gone or somebody else has answered it', () => {
	assert.equal(followShare(question, []), null);
	assert.equal(followShare(question, [expense()]), null);
	assert.equal(followShare(question, [expense(share('old', 1000, '2027-01-01'))]), null);
});

test('the question before a deletion stays as it was asked', () => {
	const remove = { kind: 'delete', expense: expense(asked) } as const;
	assert.equal(followShare(remove, []), remove);
});

test('payments since the expense are named before its share is marked as paid as well', () => {
	const shared = {
		...expense(asked),
		paidByMemberId: 'leo',
		currency: 'EUR',
		createdAt: '2027-01-01T10:00:00Z',
	} as Expense;
	const pay = (completedAt: string, rest = {}) => ({
		fromMemberId: 'mina',
		toMemberId: 'leo',
		amountCents: 400,
		currency: 'EUR',
		completedAt,
		...rest,
	});
	const payments = [
		pay('2027-01-01T11:00:00Z'),
		pay('2027-01-02T11:00:00Z'),
		pay('2026-12-31T11:00:00Z'),
		pay('2027-01-02T11:00:00Z', { currency: 'PLN' }),
		pay('2027-01-02T11:00:00Z', { fromMemberId: 'leo', toMemberId: 'mina' }),
	];
	assert.equal(paidSince({ kind: 'settle', expense: shared, split: asked }, payments), 800);
	const paid = { ...asked, settledAt: '2027-01-01' };
	assert.equal(paidSince({ kind: 'settle', expense: shared, split: paid }, payments), 0);
});
