import assert from 'node:assert/strict';
import test from 'node:test';
import { ownBalances } from '~/lib/own-balance';

type Balances = Parameters<typeof ownBalances>[0];

const net = (memberId: string, cents: number, currency = 'EUR') =>
	({ memberId, memberName: memberId, color: null, cents, currency }) satisfies Balances[number];

test('what others owe adds up, and debts between others stay apart', () => {
	const { own, others } = ownBalances(
		[net('mia', 3000), net('jonas', -1000), net('ben', -2500), net('aylin', 500)],
		'mia',
	);
	assert.equal(own.length, 1);
	assert.equal(own[0]?.owed, true);
	assert.equal(own[0]?.cents, 3000);
	assert.equal(
		others.reduce((sum, debt) => sum + debt.cents, 0),
		500,
	);
});

test('own debts are marked as owing, per currency', () => {
	const { own } = ownBalances(
		[net('mia', -700), net('ben', 700), net('mia', 200, 'CHF'), net('ben', -200, 'CHF')],
		'mia',
	);
	assert.deepEqual(
		own.map(({ currency, owed, cents }) => ({ currency, owed, cents })),
		[
			{ currency: 'CHF', owed: true, cents: 200 },
			{ currency: 'EUR', owed: false, cents: 700 },
		],
	);
});

test('a settled person has no balance', () => {
	assert.deepEqual(ownBalances([net('mia', 0), net('ben', 0)], 'mia').own, []);
});
