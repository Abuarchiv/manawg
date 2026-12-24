import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Expense } from '@/features/expenses/expense-types';
import { ledgerMonths } from './ledger-days';

const now = new Date(2026, 11, 22, 20, 0);
const expense = (id: string, occurredAt: string): Expense => ({
	id,
	paidByMemberId: 'a',
	amountCents: 100,
	currency: 'EUR',
	description: id,
	category: 'other',
	imageUrl: null,
	occurredAt,
	createdAt: occurredAt,
	updatedAt: occurredAt,
	splits: [],
});
const at = (month: number, day: number, hour: number, year = 2026) =>
	new Date(year, month - 1, day, hour).toISOString();

test('expenses fall into their local month, newest first, an unreadable date comes last', () => {
	const months = ledgerMonths(
		[
			expense('c', 'broken'),
			expense('early', at(12, 2, 9)),
			expense('late', at(12, 22, 18)),
			expense('old', at(11, 30, 23)),
			expense('year', at(12, 18, 12, 2025)),
		],
		{ locale: 'de', now },
	);
	assert.deepEqual(
		months.map((month) => [
			month.label.values?.date ?? month.label.key,
			month.expenses.map(({ id }) => id),
		]),
		[
			['Dezember', ['late', 'early']],
			['November', ['old']],
			['Dezember 2025', ['year']],
			['expenses.history.unknownDate', ['c']],
		],
	);
});
