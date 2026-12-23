import assert from 'node:assert/strict';
import { test } from 'node:test';
import { meFirst } from './people-order';

test('the viewer comes first, everyone else keeps the order of the member list', () => {
	const order = (ids: string[]) => meFirst(ids, (id) => id, ['mina', 'aylin', 'me', 'leo'], 'me');
	assert.deepEqual(order(['leo', 'mina', 'me', 'aylin']), ['me', 'mina', 'aylin', 'leo']);
	assert.deepEqual(order(['gone', 'leo', 'mina']), ['mina', 'leo', 'gone']);
});
