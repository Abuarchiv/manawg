import assert from 'node:assert/strict';
import { test } from 'node:test';
import { moneyHeadline } from './money-headline';

const debt = (fromId: string, toId: string, cents: number, currency = 'EUR') => ({
	fromId,
	fromName: fromId,
	toId,
	toName: toId,
	cents,
	currency,
});

test('sums what the member owes and puts the biggest debt first', () => {
	const headline = moneyHeadline([debt('me', 'leo', 1569), debt('me', 'mina', 10290)], 'me');
	assert.equal(headline?.cents, 11859);
	assert.equal(headline?.iOwe, true);
	assert.deepEqual(
		headline?.debts.map((item) => item.toId),
		['mina', 'leo'],
	);
});

test('never adds up two currencies or two directions', () => {
	const headline = moneyHeadline(
		[debt('me', 'mina', 1000), debt('mina', 'me', 12345, 'CHF'), debt('leo', 'me', 900)],
		'me',
	);
	assert.deepEqual(
		[headline?.cents, headline?.currency, headline?.iOwe, headline?.debts.length],
		[12345, 'CHF', false, 1],
	);
});

test('nothing open means no sum', () => {
	assert.equal(moneyHeadline([], 'me'), null);
});
