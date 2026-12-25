import assert from 'node:assert/strict';
import test from 'node:test';
import { typedAmount } from './typed-amount';

test('letters and signs never reach the amount, a pasted one loses its currency', () => {
	assert.equal(typedAmount('12a', '12', 'de'), '12');
	assert.equal(typedAmount('-5', '', 'de'), '5');
	assert.equal(typedAmount('1.234,50 €', '', 'de'), '1.234,50');
});

test('a third decimal is refused, a group of thousands is not', () => {
	assert.equal(typedAmount('12,505', '12,50', 'de'), '12,50');
	assert.equal(typedAmount('1.234', '1.23', 'de'), '1.234');
	assert.equal(typedAmount('12.505', '12.50', 'en'), '12.50');
	assert.equal(typedAmount('1,234', '1,23', 'en'), '1,234');
});
