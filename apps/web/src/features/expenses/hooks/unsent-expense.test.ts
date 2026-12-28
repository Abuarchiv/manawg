import assert from 'node:assert/strict';
import test from 'node:test';
import { buildSplitsFromForm } from '@/features/expenses/expense-split-input';
import { splitRotation, unsentId } from './unsent-expense';

test('the cent that cannot be shared stays with the same person while the expense is saved', () => {
	const saved = [{ id: 'one' }, { id: 'two' }];
	const splits = (expenses: { id: string }[]) =>
		buildSplitsFromForm({
			splitMode: 'equal',
			members: ['a', 'b', 'c', 'd'].map((id) => ({ id, active: true })),
			manualSplits: {},
			amountCents: 1001,
			rotationOffset: splitRotation(expenses),
			currency: 'EUR',
			locale: 'de',
		});
	const shown = splits(saved);
	assert.ok(shown.ok);
	assert.equal(shown.splits.filter((split) => split.amountCents === 251).length, 1);
	assert.deepEqual(splits([{ id: unsentId('key') }, ...saved]), shown);
});
