import assert from 'node:assert/strict';
import test from 'node:test';
import type { Expense } from '@/features/expenses/expense-types';
import { matchesLedgerQuery } from './ledger-search';

const finds = (
	query: string,
	amountCents: number,
	description = 'Wocheneinkauf',
	currency = 'EUR',
) =>
	matchesLedgerQuery(
		{ description, category: 'groceries', paidByMemberId: 'm', amountCents, currency } as Expense,
		query,
		() => 'Mina',
		() => 'Lebensmittel',
	);

test('an amount is found as it is written, with either separator or as whole euros', () => {
	for (const query of ['38,64', '38.64', '38,6', '38', '38,', '38,64 €', '38,64€', 'mina 38']) {
		assert.ok(finds(query, 3864), query);
	}
	for (const query of ['3', '8,64', '38,65', '39', 'leo 38']) assert.ok(!finds(query, 3864), query);
});

test('thousands may be grouped, and a number in the text still counts', () => {
	assert.ok(finds('1.234,50', 123_450));
	assert.ok(finds('1234', 123_450));
	assert.ok(finds('24', 500, 'Bahn 24'));
});

test('an amount is searched with the decimals of its currency', () => {
	for (const query of ['1280', '1,280', '¥1280']) assert.ok(finds(query, 1280, 'x', 'JPY'), query);
	assert.ok(!finds('12,80', 1280, 'x', 'JPY'));
	for (const query of ['1.250', '1,25', '1']) assert.ok(finds(query, 1250, 'x', 'KWD'), query);
	assert.ok(!finds('12,50', 1250, 'x', 'KWD'));
});
