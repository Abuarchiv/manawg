import assert from 'node:assert/strict';
import test from 'node:test';
import type { ShoppingItem } from './components/shopping-types';
import { matchNames } from './shopping-history';

const item = (name: string, day: number | null, quantity: string | null = null): ShoppingItem => ({
	id: `${name}-${day}`,
	addedByMemberId: 'm',
	name,
	quantity,
	boughtAt: day === null ? null : `2026-01-${String(day).padStart(2, '0')}T10:00:00.000Z`,
	boughtByMemberId: null,
	createdAt: '2026-01-01T00:00:00.000Z',
});

test('the most often bought name comes first, with the amount used last', () => {
	const items = [
		item('Milchreis', 9),
		item('Milch', 1, '1 l'),
		item('milch', 5, '2 l'),
		item('Brot', 7),
	];
	assert.deepEqual(matchNames(items, [], 'mil'), [
		{ name: 'milch', quantity: '2 l' },
		{ name: 'Milchreis', quantity: null },
	]);
});

test('open items are not offered, other suggestions follow the history', () => {
	const items = [item('Milch', 1), item('Milch', null), item('Mehl', 2)];
	assert.deepEqual(matchNames(items, ['Milch', 'Mehl', 'Mandeln'], 'm'), [
		{ name: 'Mehl', quantity: null },
		{ name: 'Mandeln', quantity: null },
	]);
});

test('at most six are shown', () => {
	const items = Array.from({ length: 10 }, (_, index) => item(`Saft ${index}`, index + 1));
	assert.equal(matchNames(items, [], 'saft').length, 6);
});
