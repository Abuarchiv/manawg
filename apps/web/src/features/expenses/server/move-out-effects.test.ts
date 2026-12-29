import assert from 'node:assert/strict';
import { mock, test } from 'node:test';

const chores = { title: 'title' };
const recurringExpenses = { description: 'description' };
const rows = new Map<unknown, unknown[]>();
mock.module('@/core/db', {
	namedExports: {
		chores,
		recurringExpenses,
		db: {
			select: () => ({
				from: (table: unknown) => ({
					where: () => ({ orderBy: async () => rows.get(table) ?? [] }),
				}),
			}),
		},
	},
});
const { loadMoveOutEffects } = await import('./move-out-effects');

const shared = (...ids: string[]) =>
	JSON.stringify(ids.map((debtorMemberId) => ({ debtorMemberId, amountCents: 500 })));

test('fixed costs pause for whoever pays or shares them, not for the others', async () => {
	rows.set(chores, [{ title: 'Bad' }]);
	rows.set(recurringExpenses, [
		{ description: 'Miete', paidByMemberId: 'mia', splitsJson: shared('ben') },
		{ description: 'Strom', paidByMemberId: 'ben', splitsJson: shared('ben', 'mia') },
		{ description: 'Netflix', paidByMemberId: 'ben', splitsJson: shared('ben', 'leo') },
	]);
	assert.deepEqual(await loadMoveOutEffects('wg', 'mia'), {
		freedChores: ['Bad'],
		pausedCosts: ['Miete', 'Strom'],
	});
});
