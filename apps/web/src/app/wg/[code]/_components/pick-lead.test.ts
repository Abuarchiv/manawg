import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Story } from '@/composition/stories';
import { pickLead } from './pick-lead';

const NOW = Date.parse('2026-12-23T12:00:00.000Z');
const story = (memberId: string, daysAgo: number, postKind?: string): Story => ({
	memberId,
	memberName: memberId,
	kind: postKind ? 'announcement' : 'chore',
	timestamp: new Date(NOW - daysAgo * 86_400_000).toISOString(),
	subjects: ['x'],
	...(postKind ? { postKind } : {}),
});

test('a post that asks for something leads before a newer one that only tells', () => {
	const chore = story('mina', 0);
	const info = story('leo', 0.5, 'info');
	const problem = story('mina', 1, 'problem');
	assert.equal(pickLead([chore, info, problem], 'jonas', NOW), problem);
	assert.equal(pickLead([chore, info], 'jonas', NOW), info);
});

test('old posts and own entries only lead when nothing newer of the others is there', () => {
	const own = story('jonas', 0, 'question');
	const chore = story('mina', 1);
	const old = story('leo', 5, 'problem');
	assert.equal(pickLead([own, chore, old], 'jonas', NOW), chore);
	assert.equal(pickLead([own], 'jonas', NOW), own);
	assert.equal(pickLead([], 'jonas', NOW), undefined);
});
