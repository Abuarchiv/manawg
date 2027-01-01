import assert from 'node:assert/strict';
import { test } from 'node:test';
import { reminderReason, reminderRows } from './reminder-debts';

const members = ['anna', 'ben', 'carla'].map((id) => ({ id, name: id }));
const now = new Date('2026-09-11T10:00:00.000Z');

function expense(
	id: string,
	paidByMemberId: string,
	debtorMemberId: string,
	amountCents: number,
	settledAt: string | null = null,
) {
	return {
		id,
		paidByMemberId,
		currency: 'EUR',
		description: id,
		category: 'other' as const,
		occurredAt: '2026-09-01T10:00:00.000Z',
		splits: [{ debtorMemberId, amountCents, settledAt }],
	};
}

test('a member whose debts and claims cancel out gets no row', () => {
	// Ben owes Anna 10,00 and gets 10,00 from Carla: Carla pays Anna, Ben pays nothing.
	const expenses = [expense('rent', 'anna', 'ben', 1000), expense('pizza', 'ben', 'carla', 1000)];
	const [row, ...others] = reminderRows(expenses, members, [], now);
	assert.deepEqual(others, []);
	assert.equal(row?.debtorId, 'carla');
	assert.equal(row?.creditorId, 'anna');
	assert.equal(row?.amountCents, 1000);
	assert.equal(row && reminderReason(row, expenses).kind, 'netted');
	assert.equal(row?.since, null);
});

test('the amount is what is left after setting off debts across the flat', () => {
	const rent = expense('rent', 'anna', 'ben', 1000);
	const [direct] = reminderRows([rent], members, [], now);
	assert.deepEqual(direct, {
		debtorId: 'ben',
		creditorId: 'anna',
		currency: 'EUR',
		amountCents: 1000,
		oldestAge: 10,
		since: '2026-09-01T10:00:00.000Z',
	});
	// Anna owes Carla 4,00: Ben now pays Anna 6,00 of the 10,00 he owes her directly.
	const [netted] = reminderRows([rent, expense('bus', 'carla', 'anna', 400)], members, [], now);
	assert.equal(netted?.amountCents, 600);
	assert.equal(netted?.oldestAge, 10);
});

test('the reason names the open shares of the debtor, the largest first', () => {
	const debt = { debtorId: 'ben', creditorId: 'anna', currency: 'EUR', amountCents: 1500 };
	const expenses = [
		expense('soap', 'anna', 'ben', 500),
		expense('pizza', 'anna', 'ben', 1000),
		expense('paid', 'anna', 'ben', 9000, '2026-09-02T10:00:00.000Z'),
		expense('bus', 'carla', 'ben', 700),
	];
	const names = (amountCents: number) => {
		const { items, kind } = reminderReason({ ...debt, amountCents }, expenses);
		return [kind, ...items.map((item) => item.id)];
	};
	assert.deepEqual(names(1500), ['direct', 'pizza', 'soap']);
	assert.deepEqual(names(1200), ['mixed', 'pizza', 'soap']);
});

test('an expense already paid in cash is no reason for a later debt', () => {
	const rent = expense('rent', 'anna', 'ben', 40000);
	const pizza = {
		...expense('pizza', 'anna', 'ben', 1000),
		occurredAt: '2026-09-05T10:00:00.000Z',
	};
	const debt = { debtorId: 'ben', creditorId: 'anna', currency: 'EUR', amountCents: 1000 };
	const cash = { fromMemberId: 'ben', toMemberId: 'anna', amountCents: 40000, currency: 'EUR' };
	const { items, kind } = reminderReason(debt, [rent, pizza], [cash]);
	assert.deepEqual([kind, ...items.map((item) => item.id)], ['direct', 'pizza']);
});
