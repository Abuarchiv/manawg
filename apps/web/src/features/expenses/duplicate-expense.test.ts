import assert from 'node:assert/strict';
import { test } from 'node:test';
import { findDuplicateExpense, shortTitle } from '@/features/expenses/duplicate-expense';

const at = (day: number) => new Date(2026, 2, day, 12).toISOString();
const entry = {
	amountCents: 2350,
	currency: 'EUR',
	description: 'Rewe Einkauf',
	occurredOn: '2026-03-10',
};
const existing = (
	patch: Partial<Record<'description' | 'currency' | 'occurredAt', string>> = {},
) => ({
	amountCents: 2350,
	currency: 'EUR',
	description: 'Rewe Einkauf',
	occurredAt: at(10),
	...patch,
});

test('the same title, amount and day is found despite case and spacing', () => {
	const before = existing({ description: '  rewe   EINKAUF ' });
	assert.equal(findDuplicateExpense(entry, [before]), before);
});

test('one day apart counts, two do not', () => {
	for (const day of [9, 11]) {
		const before = existing({ occurredAt: at(day) });
		assert.equal(findDuplicateExpense(entry, [before]), before, `day ${day}`);
	}
	for (const day of [8, 12]) {
		assert.equal(findDuplicateExpense(entry, [existing({ occurredAt: at(day) })]), null);
	}
});

test('another amount or currency is another expense', () => {
	assert.equal(findDuplicateExpense({ ...entry, amountCents: 2351 }, [existing()]), null);
	assert.equal(findDuplicateExpense(entry, [existing({ currency: 'CHF' })]), null);
});

test('accents and the Turkish dotted I do not matter', () => {
	for (const [typed, saved] of [
		['Bücher', 'bucher'],
		['İNDİRİM', 'indirim'],
	] as const) {
		const before = existing({ description: saved });
		assert.equal(findDuplicateExpense({ ...entry, description: typed }, [before]), before);
	}
});

test('two shops with the same photo are not the same expense', () => {
	const typed = { ...entry, amountCents: 500, description: 'Aldi' };
	const before = { ...existing({ description: 'Lidl' }), amountCents: 500 };
	assert.equal(findDuplicateExpense(typed, [before]), null);
});

test('no title or an unreadable date finds nothing', () => {
	assert.equal(
		findDuplicateExpense({ ...entry, description: '  ' }, [existing({ description: '' })]),
		null,
	);
	assert.equal(findDuplicateExpense(entry, [existing({ occurredAt: 'kaputt' })]), null);
	assert.equal(findDuplicateExpense({ ...entry, occurredOn: '' }, [existing()]), null);
});

test('of two matches the first in the list is named', () => {
	const newest = existing({ occurredAt: at(11) });
	assert.equal(findDuplicateExpense(entry, [newest, existing()]), newest);
});

test('a long title is cut for the hint without splitting a character', () => {
	assert.equal(shortTitle('Rewe Einkauf', 'Jo'), 'Rewe Einkauf');
	assert.equal(shortTitle('a'.repeat(16), 'Jo'), 'a'.repeat(16));
	assert.equal(shortTitle('a'.repeat(17), 'Jo'), `${'a'.repeat(15)}…`);
	const family = '👨‍👩‍👧';
	assert.equal(shortTitle(family.repeat(17), 'Jo'), `${family.repeat(15)}…`);
	assert.equal(shortTitle(`${'a'.repeat(14)} bcdef`, 'Jo'), `${'a'.repeat(14)}…`);
	// A long name takes its room from the title, down to a floor.
	assert.equal(shortTitle('a'.repeat(30), 'Alexandra'), `${'a'.repeat(11)}…`);
});
