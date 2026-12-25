import assert from 'node:assert/strict';
import test from 'node:test';
import type { Expense } from '@/features/expenses/expense-types';
import { matchesLedgerQuery } from './ledger-search';

const finds = (query: string, amountCents: number, description = 'Wocheneinkauf') =>
	matchesLedgerQuery(
		{ description, category: 'groceries', paidByMemberId: 'm', amountCents } as Expense,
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
