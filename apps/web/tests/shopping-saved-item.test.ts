import assert from 'node:assert/strict';
import test from 'node:test';

const { hasSavedItem } = await import('../src/features/shopping/shopping-view.ts');

const row = (id: string) => ({
	id,
	addedByMemberId: 'member-a',
	name: 'Milch',
	quantity: null,
	boughtAt: null,
	boughtByMemberId: null,
	createdAt: '2026-12-18T10:00:00.000Z',
});

test('an empty list or a list of unsaved items has no saved item', () => {
	assert.equal(hasSavedItem([]), false);
	// Optimistic row while the save runs (and after a failed save it is gone again).
	assert.equal(hasSavedItem([row('tmp-key-1')]), false);
	// Queued offline, not on the server yet.
	assert.equal(hasSavedItem([row('shopping:ABC123:1734516000000:milch')]), false);
});

test('a server item counts as saved, also next to unsaved ones', () => {
	assert.equal(hasSavedItem([row('3f2b8c1e-1111-4a2b-9c3d-123456789abc')]), true);
	assert.equal(hasSavedItem([row('tmp-key-2'), row('3f2b8c1e-1111-4a2b-9c3d-123456789abc')]), true);
});
