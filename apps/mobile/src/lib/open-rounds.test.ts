import assert from 'node:assert/strict';
import test from 'node:test';
import type { TodayImportantItem } from '@/composition/dashboard-today';
import { openRounds } from '~/lib/open-rounds';

const row = (kind: 'chore' | 'shopping', entityId: string) =>
	({
		kind,
		entityId,
		expectedNextDueAt: '2026-12-28T11:00:00.000Z',
		expectedAssignedMemberId: 'jonas',
	}) as TodayImportantItem;
const chore = (nextDueAt: string, assignedMemberId: string | null) => [
	{ id: 'bath', nextDueAt, assignedMemberId },
];

test('a finished round leaves the start page before the dashboard is read again', () => {
	const items = [row('chore', 'bath'), row('shopping', 'bath')];
	assert.deepEqual(openRounds(items, chore('2027-01-04T11:00:00.000Z', 'lena')), [items[1]]);
	assert.deepEqual(openRounds(items, chore('2026-12-28T11:00:00.000Z', 'lena')), [items[1]]);
	assert.deepEqual(openRounds(items, chore('2026-12-28T11:00:00.000Z', 'jonas')), items);
	assert.deepEqual(openRounds(items, []), items);
});
