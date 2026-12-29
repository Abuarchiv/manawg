import assert from 'node:assert/strict';
import test from 'node:test';

const store = new Map<string, string>();
Object.assign(globalThis, {
	window: {
		localStorage: {
			getItem: (key: string) => store.get(key) ?? null,
			setItem: (key: string, value: string) => void store.set(key, value),
			removeItem: (key: string) => void store.delete(key),
		},
	},
});

const { keepReceipt, keptReceipt } = await import('./chore-undo-receipt');

const owner = { shareCode: 'MTE8PZAT', memberId: 'anna' };
const receipt = {
	completionId: 'c1',
	previous: {
		nextDueAt: '2026-12-29T12:00:00.000Z',
		assignedMemberId: 'anna',
		anchorAt: '2026-12-01T12:00:00.000Z',
	},
	after: {
		nextDueAt: '2027-01-05T12:00:00.000Z',
		assignedMemberId: 'ben',
		anchorAt: '2026-12-01T12:00:00.000Z',
	},
};
const chore = { id: 'bath', ...receipt.after };
const hour = 60 * 60_000;

test('a completion can be taken back on this device while nothing changed since', () => {
	keepReceipt(owner, chore.id, receipt, 0);
	assert.deepEqual(keptReceipt(owner, chore, 23 * hour), receipt);
	assert.equal(keptReceipt(owner, chore, 25 * hour), null);
	assert.equal(keptReceipt(owner, { ...chore, assignedMemberId: 'cem' }, hour), null);
	assert.equal(keptReceipt(owner, { ...chore, nextDueAt: '2027-01-12T12:00:00.000Z' }, hour), null);
	assert.equal(keptReceipt(owner, { ...chore, anchorAt: chore.nextDueAt }, hour), null);
	assert.equal(keptReceipt({ ...owner, memberId: 'ben' }, chore, hour), null);
});
