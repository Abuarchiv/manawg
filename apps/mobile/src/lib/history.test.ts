import assert from 'node:assert/strict';
import test from 'node:test';
import type { Expense } from '@/features/expenses/expense-types';
import { recentHistory } from '~/lib/history';

const expense = (id: string, occurredAt: string) => ({ id, occurredAt }) as Expense;
const payment = (id: string, completedAt: string) => ({
	id,
	completedAt,
	fromMemberId: 'a',
	toMemberId: 'b',
	amountCents: 100,
	currency: 'EUR',
});
const keys = (entries: ReturnType<typeof recentHistory>) => entries.map((entry) => entry.key);

const expenses = [
	expense('e3', '2026-12-22T12:00:00Z'),
	expense('e2', '2026-12-20T18:00:00Z'),
	expense('e1', '2026-12-18T12:00:00Z'),
];

test('payments stand between the expenses of their time', () => {
	const payments = [payment('p1', '2026-12-20T19:00:00Z'), payment('p2', '2026-12-23T08:00:00Z')];
	assert.deepEqual(keys(recentHistory(expenses, payments, 10)), ['p2', 'e3', 'p1', 'e2', 'e1']);
});

test('payments older than a shortened list are left out', () => {
	const payments = [payment('p1', '2026-12-19T08:00:00Z')];
	assert.deepEqual(keys(recentHistory(expenses, payments, 2)), ['e3', 'e2']);
	assert.equal(recentHistory(expenses, payments, 3).length, 4);
});
