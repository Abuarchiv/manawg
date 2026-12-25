import assert from 'node:assert/strict';
import test from 'node:test';

const { distributeRemainderCents, openSplitCents } = await import('./manual-split-distribute');

const members = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];

test('tops up empty fields when too little was entered', () => {
	const next = distributeRemainderCents({ a: '10,00' }, members, 2000);
	// 20€ split across the two empty members (b, c), 10€ each.
	assert.deepEqual(next, { a: '10,00', b: '10,00', c: '10,00' });
});

test('tops up everyone once every field has an amount', () => {
	const next = distributeRemainderCents({ a: '1,00', b: '2,00', c: '3,00' }, members, 300);
	assert.deepEqual(next, { a: '2,00', b: '3,00', c: '4,00' });
});

test('leaves the share of someone who moved out as it is', () => {
	const next = distributeRemainderCents({ gone: '25,00' }, members, 300);
	assert.deepEqual(next, { gone: '25,00', a: '1,00', b: '1,00', c: '1,00' });
});

test('is pure: same input, same output, input left untouched', () => {
	// A second (StrictMode) run of the state updater must not lose cents.
	const current = Object.freeze({ a: '10,00' });
	const first = distributeRemainderCents(current, members, 2001);
	assert.deepEqual(distributeRemainderCents(current, members, 2001), first);
	assert.deepEqual(first, { a: '10,00', b: '10,01', c: '10,00' });
});

test('tops up a field that holds 0,00', () => {
	const next = distributeRemainderCents({ a: '0,00', b: '1,00' }, [{ id: 'a' }, { id: 'b' }], 500);
	assert.deepEqual(next, { a: '5,00', b: '1,00' });
});

test('tells what is still open, and what is too much', () => {
	assert.equal(openSplitCents({ a: '7,80', b: '' }, 1170), 390);
	assert.equal(openSplitCents({ a: '7,80', b: '11,40' }, 1170), -750);
	assert.equal(openSplitCents({ a: '7.80' }, 780, 'en'), 0);
});
