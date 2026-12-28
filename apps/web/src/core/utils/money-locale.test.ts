import assert from 'node:assert/strict';
import test from 'node:test';

const { formatMoney } = await import('./money');

const NBSP = '\u00a0';

test('formatMoney defaults to German and does not change', () => {
	assert.equal(formatMoney(1250, 'EUR'), `12,50${NBSP}€`);
	assert.equal(formatMoney(-50, 'EUR'), `-0,50${NBSP}€`);
	assert.equal(formatMoney(1250, 'EUR', { signed: true }), `+12,50${NBSP}€`);
	assert.equal(formatMoney(1250, 'EUR', { locale: 'de' }), `12,50${NBSP}€`);
});

test('formatMoney formats English amounts with the pound-style layout', () => {
	assert.equal(formatMoney(1250, 'EUR', { locale: 'en' }), '€12.50');
	assert.equal(formatMoney(123456, 'EUR', { locale: 'en' }), '€1,234.56');
	assert.equal(formatMoney(1250, 'EUR', { locale: 'en', signed: true }), '+€12.50');
	assert.equal(formatMoney(-0.4, 'EUR', { locale: 'en' }), '€0.00');
});
