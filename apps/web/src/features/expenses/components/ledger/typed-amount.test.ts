import assert from 'node:assert/strict';
import test from 'node:test';
import { typedAmount } from './typed-amount';

test('letters and signs never reach the amount, a pasted one loses its currency', () => {
	assert.equal(typedAmount('12a', '12', 'EUR', 'de'), '12');
	assert.equal(typedAmount('-5', '', 'EUR', 'de'), '5');
	assert.equal(typedAmount('1.234,50 €', '', 'EUR', 'de'), '1.234,50');
});

test('a third decimal is refused, a group of thousands is not', () => {
	assert.equal(typedAmount('12,505', '12,50', 'EUR', 'de'), '12,50');
	assert.equal(typedAmount('1.234', '1.23', 'EUR', 'de'), '1.234');
	assert.equal(typedAmount('12.505', '12.50', 'EUR', 'en'), '12.50');
	assert.equal(typedAmount('1,234', '1,23', 'EUR', 'en'), '1,234');
});

test('the decimals follow the currency', () => {
	assert.equal(typedAmount('12,', '12', 'JPY', 'de'), '12,');
	assert.equal(typedAmount('12,5', '12', 'JPY', 'de'), '12');
	assert.equal(typedAmount('12,505', '12,50', 'KWD', 'de'), '12,505');
	assert.equal(typedAmount('12,5055', '12,505', 'KWD', 'de'), '12,505');
});
