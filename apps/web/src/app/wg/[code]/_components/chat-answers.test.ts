import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Story } from '@/composition/stories';
import { chatAnswers, storyKey } from './chat-answers';

const members = [
	{ id: 'm1', name: 'Mina' },
	{ id: 'm2', name: 'Leo' },
];
const story = (kind: Story['kind'], timestamp: string, ...subjects: string[]): Story => ({
	memberId: 'm1',
	memberName: 'Mina',
	kind,
	timestamp,
	day: timestamp.slice(0, 10),
	subjects,
});
const says = (body: string, createdAt: string, senderMemberId = 'm2') => ({
	senderMemberId,
	body,
	createdAt,
});

test('a reply lands below the newest entry it can be about, in the order it was written', () => {
	const older = story('chore', '2026-12-20T10:00:00.000Z', 'Bad putzen');
	const newer = story('chore', '2026-12-22T10:00:00.000Z', 'Bad putzen');
	const answers = chatAnswers(
		[
			says('@Mina zu „Bad putzen“: Danke!', '2026-12-21T09:00:00.000Z'),
			says('@Mina about “Bad putzen”: Looks great', '2026-12-22T11:00:00.000Z'),
			says('@Mina zu „Bad putzen“: Bitte', '2026-12-22T12:00:00.000Z', 'm1'),
			says('@Mina hast du kurz Zeit?', '2026-12-22T13:00:00.000Z'),
		],
		members,
		[newer, older],
		'Europe/Berlin',
	);
	assert.deepEqual(
		answers.get(storyKey(older))?.map((answer) => answer.text),
		['Danke!'],
	);
	assert.deepEqual(
		answers.get(storyKey(newer))?.map((answer) => `${answer.memberName}: ${answer.text}`),
		['Leo: Looks great', 'Mina: Bitte'],
	);
});

test('a reply stays with its shopping trip when more is bought later that day', () => {
	const before = story('shopping', '2026-12-22T10:00:00.000Z', 'Brot');
	const after = story('shopping', '2026-12-22T18:00:00.000Z', 'Milch', 'Brot');
	const nextDay = story('shopping', '2026-12-23T10:00:00.000Z', 'Brot');
	const answers = chatAnswers(
		[says('@Mina zu „Brot“: Lecker', '2026-12-22T11:00:00.000Z')],
		members,
		[nextDay, after],
		'Europe/Berlin',
	);
	assert.equal(storyKey(before), storyKey(after));
	assert.equal(answers.get(storyKey(after))?.length, 1);
	assert.equal(answers.get(storyKey(nextDay)), undefined);
});
