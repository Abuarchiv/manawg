import assert from 'node:assert/strict';
import test from 'node:test';
import type { FeedActivityItem } from './activity-types';
import { buildStories } from './stories';

const NOW = Date.parse('2026-12-23T18:00:00Z');
const MEMBERS = [
	{ id: 'a', name: 'Anna', active: true },
	{ id: 'b', name: 'Ben', active: true },
	{ id: 'c', name: 'Cem', active: false },
];
const item = (
	memberId: string,
	kind: FeedActivityItem['kind'],
	timestamp: string,
	subject?: string,
): FeedActivityItem => ({
	kind,
	timestamp,
	memberId,
	memberName: memberId,
	text: subject ?? 'edited',
	...(subject ? { subject } : {}),
});

test('one shopping day is one story, stories run oldest first and the reader comes first', () => {
	const stories = buildStories(
		[
			item('b', 'shopping', '2026-12-23T10:05:00Z', 'Milk'),
			item('b', 'shopping', '2026-12-23T10:00:00Z', 'Bread'),
			item('b', 'chore', '2026-12-22T10:00:00Z', 'Bathroom'),
			item('a', 'expense', '2026-12-20T10:00:00Z', 'Pizza'),
		],
		MEMBERS,
		'a',
		NOW,
	);
	assert.deepEqual(
		stories.map((entry) => [entry.name, entry.stories.map((story) => story.subjects)]),
		[
			['Anna', [['Pizza']]],
			['Ben', [['Bathroom'], ['Milk', 'Bread']]],
		],
	);
});

test('old entries, edits and members who moved out have no story', () => {
	const stories = buildStories(
		[
			item('b', 'chore', '2026-12-10T10:00:00Z', 'Old'),
			item('b', 'audit', '2026-12-23T10:00:00Z'),
			item('c', 'chore', '2026-12-23T10:00:00Z', 'Bathroom'),
		],
		MEMBERS,
		'a',
		NOW,
	);
	assert.deepEqual(stories, []);
});
