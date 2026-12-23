import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Expense } from '@/features/expenses/expense-types';
import { dayLabel, ledgerMonths, posterIds } from './ledger-days';

const now = new Date(2026, 11, 22, 20, 0);
const expense = (id: string, occurredAt: string, amountCents = 100): Expense => ({
	id,
	paidByMemberId: 'a',
	amountCents,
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

test('the largest of about six expenses becomes a picture, and new ones do not move the others', () => {
	const pictures = (days: number) => {
		const cents = (day: number) => (day === 3 || day === 9 ? 900 : day * 10);
		const items = Array.from({ length: days }, (_, index) =>
			expense(`${index + 1}`, at(12, index + 1, 9), cents(index + 1)),
		);
		return [...posterIds(ledgerMonths(items, { locale: 'de', now }))];
	};
	assert.deepEqual(pictures(3), []);
	assert.deepEqual(pictures(4), ['3']);
	// Three more are too few for a picture of their own.
	assert.equal(pictures(9).length, 1);
	assert.deepEqual(pictures(10), ['3', '9']);
	assert.deepEqual(pictures(15), ['3', '9']);
});

test('a day is named by today and yesterday, then by its date, another year with its year', () => {
	const label = (iso: string, short: boolean) => {
		const { key, values } = dayLabel(new Date(iso), now, 'de', short);
		return values?.date ?? key;
	};
	assert.equal(label(at(12, 22, 9), true), 'expenses.history.today');
	assert.equal(label(at(12, 21, 9), true), 'expenses.history.yesterday');
	assert.equal(label(at(12, 18, 12), true), '18. Dez.');
	assert.equal(label(at(12, 18, 12), false), 'Freitag, 18. Dezember');
	assert.equal(label(at(12, 18, 12, 2025), false), 'Donnerstag, 18. Dezember 2025');
});
