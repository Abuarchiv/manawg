import assert from 'node:assert/strict';
import test from 'node:test';
import { ApiError } from '~/lib/api-errors';
import { equalSplits, expenseRequest } from '~/lib/expense-request';
import { createIdempotentSender } from '~/lib/idempotent';

const entered = {
	description: 'Pizza',
	amountCents: 1000,
	chosenCategory: null,
	suggestedCategory: 'other',
	paidByMemberId: 'mia',
	participantIds: ['mia', 'jonas', 'aylin'],
	rotation: 4,
} as const;

function sender() {
	let keys = 0;
	const sent: { key: string; body: unknown }[] = [];
	const send = createIdempotentSender(() => `key-${++keys}`);
	const attempt = (rotation: number, answer: ApiError | 'ok', change = {}) =>
		send('create', expenseRequest({ ...entered, rotation, ...change }), async (key, body) => {
			sent.push({ key, body });
			if (answer !== 'ok') throw answer;
			return answer;
		});
	return { attempt, sent };
}

const lost = new ApiError(0, 'network_error');

test('a repeat after a lost answer is the same request, although the stored expense has loaded', async () => {
	const { attempt, sent } = sender();
	await assert.rejects(attempt(4, lost));
	await attempt(5, 'ok', { suggestedCategory: 'food' });
	assert.notDeepEqual(
		equalSplits(1000, entered.participantIds, 4),
		equalSplits(1000, entered.participantIds, 5),
	);
	assert.deepEqual(sent[1], sent[0]);
});

test('a changed form is a new request', async () => {
	const { attempt, sent } = sender();
	await assert.rejects(attempt(4, lost));
	await attempt(4, 'ok', { amountCents: 1100 });
	assert.notEqual(sent[1]?.key, sent[0]?.key);
});

test('the next expense and one after a refusal get a key of their own', async () => {
	const { attempt, sent } = sender();
	await attempt(4, 'ok');
	await assert.rejects(attempt(5, new ApiError(400, 'splits_invalid')));
	await attempt(5, 'ok');
	assert.equal(new Set(sent.map((request) => request.key)).size, 3);
});

test('shares add up to the amount, and the leftover cent moves on', () => {
	const cents = (rotation: number) =>
		equalSplits(1000, entered.participantIds, rotation).map((split) => split.amountCents);
	for (const rotation of [0, 1, 2]) {
		assert.equal(
			cents(rotation).reduce((sum, value) => sum + value, 0),
			1000,
		);
	}
	const first = (rotation: number) =>
		equalSplits(1000, entered.participantIds, rotation).find((split) => split.amountCents === 334)
			?.debtorMemberId;
	assert.notEqual(first(0), first(1));
	assert.deepEqual(equalSplits(1000, [], 0), []);
});
