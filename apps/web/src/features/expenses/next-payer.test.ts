import assert from 'node:assert/strict';
import test from 'node:test';

const { furthestBehind } = await import('./next-payer');

const members = ['alex', 'mina'].map((id) => ({ id, name: id, active: true }));
const expense = (paidByMemberId: string, amountCents: number) => ({
	paidByMemberId,
	currency: 'EUR',
	splits: ['alex', 'mina'].map((debtorMemberId) => ({
		debtorMemberId,
		amountCents: amountCents / 2,
		settledAt: debtorMemberId === paidByMemberId ? '2027-01-01T00:00:00.000Z' : null,
	})),
});

test('names who is behind once the gap is clear', () => {
	const expenses = [expense('alex', 600), expense('alex', 400), expense('alex', 200)];
	assert.deepEqual(furthestBehind(expenses, members, 'EUR'), { memberId: 'mina', name: 'mina' });
});

test('a gap under ten euros, few expenses or one person say nothing', () => {
	const small = [expense('alex', 600), expense('alex', 200), expense('alex', 198)];
	assert.equal(furthestBehind(small, members, 'EUR'), null);
	const two = [expense('alex', 4000), expense('alex', 4000)];
	assert.equal(furthestBehind(two, members, 'EUR'), null);
	const three = [...two, expense('alex', 4000)];
	assert.equal(furthestBehind(three, members.slice(0, 1), 'EUR'), null);
});

test('a recorded payment counts and moved-out members are not named', () => {
	const expenses = [expense('alex', 2000), expense('alex', 2000), expense('alex', 2000)];
	const paid = [{ fromMemberId: 'mina', toMemberId: 'alex', amountCents: 3000, currency: 'EUR' }];
	assert.equal(furthestBehind(expenses, members, 'EUR', paid), null);
	const movedOut = members.map((member) => ({ ...member, active: member.id === 'alex' }));
	assert.equal(furthestBehind(expenses, movedOut, 'EUR'), null);
});

test('only debts in the flat currency count', () => {
	const euro = [expense('alex', 2000), expense('alex', 2000), expense('alex', 2000)];
	assert.equal(furthestBehind(euro, members, 'CHF'), null);
});
