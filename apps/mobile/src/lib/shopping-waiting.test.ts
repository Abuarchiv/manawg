import assert from 'node:assert/strict';
import test from 'node:test';
import { ApiError } from '~/lib/api-errors';
import {
	outcomeOf,
	tickAfterAdd,
	toggleWaiting,
	type Waiting,
	waitingId,
	withWaiting,
} from '~/lib/shopping-waiting';

const milk = {
	id: 'milk',
	name: 'Milk',
	quantity: null,
	addedByMemberId: 'mina',
	boughtAt: null,
	boughtByMemberId: null,
	createdAt: '2026-12-30T08:00:00.000Z',
	updatedAt: '2026-12-30T08:00:00.000Z',
};
const now = '2026-12-31T10:00:00.000Z';
const me = { key: 'k1', memberId: 'ben', now };
const bread: Waiting = {
	kind: 'add',
	key: 'k2',
	memberId: 'ben',
	name: 'Bread',
	quantity: null,
	createdAt: now,
	boughtAt: null,
};

test('a tick without a connection shows at once and keeps what the server had', () => {
	const waiting = toggleWaiting([], milk, me);
	assert.equal(withWaiting([milk], waiting)[0]?.boughtByMemberId, 'ben');
	assert.equal(waiting[0]?.kind === 'tick' && waiting[0].item.boughtAt, null);
	// Tapped again before it was sent: nothing is left to send.
	assert.deepEqual(toggleWaiting(waiting, milk, me), []);
});

test('an item somebody else has bought meanwhile stays theirs', () => {
	const theirs = { ...milk, boughtAt: '2026-12-31T09:00:00.000Z', boughtByMemberId: 'mina' };
	assert.deepEqual(withWaiting([theirs], toggleWaiting([], milk, me)), [theirs]);
});

test('a tap on an item the server has ticked by now puts it back', () => {
	const waiting = toggleWaiting([], milk, me);
	const stored = { ...milk, boughtAt: now, boughtByMemberId: 'ben' };
	const [back] = toggleWaiting(waiting, stored, { ...me, key: 'k4' });
	assert.deepEqual([back?.key, back?.boughtAt], ['k4', null]);
});

test('an item whose answer is still on the way is not listed twice', () => {
	const stored = { ...milk, id: 'bread', name: 'bread' };
	assert.deepEqual(withWaiting([stored], [bread]), [stored]);
	// Ticked and put on the list once more, it is a new one.
	const ticked = toggleWaiting([], stored, me);
	assert.equal(withWaiting([stored], [...ticked, bread]).length, 2);
});

test('an item added and ticked without a connection is ticked after it was added', () => {
	const item = withWaiting([], [bread])[0];
	assert.ok(item);
	const waiting = toggleWaiting([bread], item, me);
	assert.equal(withWaiting([], waiting)[0]?.boughtAt, now);
	assert.equal(withWaiting([], waiting)[0]?.id, waitingId('k2'));
	const [add] = waiting;
	assert.ok(add);
	const saved = { ...milk, id: 'bread', name: 'Bread' };
	assert.deepEqual(tickAfterAdd(add, saved, 'k3'), [
		{ kind: 'tick', key: 'k3', memberId: 'ben', item: saved, boughtAt: now },
	]);
	assert.deepEqual(tickAfterAdd(bread, saved, 'k3'), []);
});

test('only an answer of the server itself ends a change', () => {
	assert.equal(outcomeOf(new ApiError(0, 'network_error')), 'offline');
	// A Wi-Fi that wants a sign-in first, and a session that has ended.
	assert.equal(outcomeOf(new ApiError(403, 'http_403')), 'offline');
	assert.equal(outcomeOf(new ApiError(401, 'auth_required')), 'offline');
	assert.equal(outcomeOf(new ApiError(500, 'server_error')), 'later');
	assert.equal(outcomeOf(new ApiError(409, 'idempotency_response_pending')), 'later');
	// The flat may have got a new code.
	assert.equal(outcomeOf(new ApiError(404, 'wg_not_found')), 'later');
	assert.equal(outcomeOf(new ApiError(409, 'shopping_item_changed')), 'refused');
});
