import assert from 'node:assert/strict';
import test from 'node:test';

const { formatAmountInput, parseAmount } = await import('./amount');

test('amount text becomes whole smallest units without rounding errors', () => {
	assert.equal(parseAmount('0,30', 'EUR', 'de'), 30);
	assert.equal(parseAmount('12,35', 'EUR', 'de'), 1235);
	assert.equal(parseAmount('0', 'EUR', 'de'), 0);
});

test('formatAmountInput renders input text with the decimals of the currency', () => {
	assert.equal(formatAmountInput(1250, 'EUR', 'de'), '12,50');
	assert.equal(formatAmountInput(5, 'EUR', 'de'), '0,05');
	assert.equal(formatAmountInput(1250, 'JPY', 'de'), '1250');
	assert.equal(formatAmountInput(1250, 'KWD', 'de'), '1,250');
});
