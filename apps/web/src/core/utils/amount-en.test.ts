import assert from 'node:assert/strict';
import test from 'node:test';

const { formatAmountInput, formatDecimal, parseAmount } = await import('./amount');

const EN_CASES: [string, number | null][] = [
	['12.50', 1250],
	['12,50', 1250],
	['12.5', 1250],
	['12,5', 1250],
	['12', 1200],
	['12.', 1200],
	['.5', 50],
	[',75', 75],
	['€12.50', 1250],
	['12.50 EUR', 1250],
	['1 234.50', 123450],
	['1,234.50', 123450],
	['1.234,50', 123450],
	['1,234,567.89', 123456789],
	// A three-digit tail is grouping in English, valid only with a comma.
	['1,234', 123400],
	['1,234,567', 123456700],
	['1.234', null],
	['1.234.567', null],
	['1234.567', null],
	['1,23,456', null],
	['1,234,56', null],
	['1.5.5', null],
	['12.345', null],
	['', null],
	['.', null],
	['abc', null],
	['-5', null],
	['1 2', null],
	['12 3', null],
	['9'.repeat(400), null],
];

for (const [input, expected] of EN_CASES) {
	test(`parseAmount en ${JSON.stringify(input)}`, () => {
		assert.equal(parseAmount(input, 'EUR', 'en'), expected);
	});
}

test('parseAmount keeps the German reading of three-digit tails', () => {
	assert.equal(parseAmount('1.234', 'EUR', 'de'), 123400);
	assert.equal(parseAmount('1.234', 'EUR', 'de'), 123400);
	assert.equal(parseAmount('1,234', 'EUR', 'de'), null);
	assert.equal(parseAmount('1,234,50', 'EUR', 'de'), null);
	assert.equal(parseAmount('12,50', 'EUR', 'de'), 1250);
});

test('amount formatters switch separators by locale', () => {
	assert.equal(formatAmountInput(1250, 'EUR', 'en'), '12.50');
	assert.equal(formatAmountInput(1250, 'EUR', 'de'), '12,50');
	assert.equal(formatAmountInput(5, 'EUR', 'de'), '0,05');
	assert.equal(formatDecimal(1.5), '1,5');
	assert.equal(formatDecimal(1.5, 'en'), '1.5');
	assert.equal(formatDecimal(2, 'en'), '2');
});

test('parseAmount rejects a thousands group that starts with zero', () => {
	assert.equal(parseAmount('0,001', 'EUR', 'en'), null);
	assert.equal(parseAmount('007,500', 'EUR', 'en'), null);
	assert.equal(parseAmount('0.500', 'EUR', 'de'), null);
	assert.equal(parseAmount('0.001', 'EUR', 'de'), null);
	assert.equal(parseAmount('0 001', 'EUR', 'en'), null);
	assert.equal(parseAmount('0 500', 'EUR', 'de'), null);
	assert.equal(parseAmount('1 234,50', 'EUR', 'de'), 123450);
	assert.equal(parseAmount('1,234', 'EUR', 'en'), 123400);
	assert.equal(parseAmount('1.234,56', 'EUR', 'de'), 123456);
});
