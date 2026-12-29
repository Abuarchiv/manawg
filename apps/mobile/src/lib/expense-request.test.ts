import assert from 'node:assert/strict';
import test from 'node:test';
import { formatAmountInput, parseAmount } from '@/core/utils/amount';
import type { Expense } from '@/features/expenses/expense-types';
import { ApiError } from '~/lib/api-errors';
import {
	equalSplits,
	expenseChanges,
	expenseRequest,
	expenseValues,
	splitLock,
} from '~/lib/expense-request';
import { createIdempotentSender } from '~/lib/idempotent';

const entered = {
	description: 'Pizza',
	amountCents: 1000,
	currency: 'EUR',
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

const stored = (shares: Record<string, number>, settled: readonly string[] = ['mia']): Expense => ({
	id: 'e1',
	paidByMemberId: 'mia',
	amountCents: Object.values(shares).reduce((sum, cents) => sum + cents, 0),
	currency: 'EUR',
	description: 'Pizza',
	category: 'food',
	imageUrl: null,
	occurredAt: '2026-12-20T18:30:00.000Z',
	createdAt: '2026-12-20T18:30:00.000Z',
	updatedAt: '2026-12-20T18:30:00.000Z',
	splits: Object.entries(shares).map(([debtorMemberId, amountCents]) => ({
		id: `split-${debtorMemberId}`,
		debtorMemberId,
		amountCents,
		settledAt: settled.includes(debtorMemberId) ? '2026-12-21T08:00:00.000Z' : null,
	})),
});
const ZONE = 'Europe/Berlin';
const anyone = () => true;

test('an edit sends only what changed, and nothing for an untouched form', () => {
	const before = stored({ mia: 333, jonas: 334, aylin: 333 });
	const values = expenseValues(before, ZONE);
	assert.deepEqual(expenseChanges(before, values, ZONE), {});
	assert.deepEqual(expenseChanges(before, { ...values, category: 'household' }, ZONE), {
		category: 'household',
	});
	const { occurredAt, ...others } = expenseChanges(before, { ...values, day: '2026-12-18' }, ZONE);
	assert.equal(occurredAt?.slice(0, 10), '2026-12-18');
	assert.deepEqual(others, {});
});

test('a new amount always brings shares that add up to it', () => {
	const before = stored({ mia: 333, jonas: 334, aylin: 333 });
	for (const amountCents of [1, 999, 1001, 100_000_000]) {
		const { splits = [], ...changes } = expenseChanges(
			before,
			{
				...expenseValues(before, ZONE),
				amountCents,
			},
			ZONE,
		);
		assert.deepEqual(changes, { amountCents });
		assert.equal(splits.length, 3);
		assert.equal(
			splits.reduce((sum, split) => sum + split.amountCents, 0),
			amountCents,
		);
	}
});

test('taking someone out or in splits the same amount anew', () => {
	const before = stored({ mia: 500, jonas: 500 });
	const { splits, ...changes } = expenseChanges(
		before,
		{
			...expenseValues(before, ZONE),
			participantIds: ['jonas', 'mia', 'aylin'],
		},
		ZONE,
	);
	assert.deepEqual(changes, {});
	assert.deepEqual(
		splits?.map((split) => split.amountCents),
		[334, 333, 333],
	);
	assert.deepEqual(
		expenseChanges(
			before,
			{ ...expenseValues(before, ZONE), participantIds: ['jonas', 'mia'] },
			ZONE,
		),
		{},
	);
});

test('uneven shares are locked and stay as they are when only the title changes', () => {
	const before = stored({ mia: 200, jonas: 800 });
	assert.equal(splitLock(before, anyone), 'elsewhere');
	assert.deepEqual(
		expenseChanges(before, { ...expenseValues(before, ZONE), description: 'Pasta' }, ZONE),
		{
			description: 'Pasta',
		},
	);
});

test('a share someone else has paid or that belongs to someone who left locks the amount', () => {
	const even = { mia: 333, jonas: 334, aylin: 333 };
	assert.equal(splitLock(stored(even), anyone), null);
	assert.equal(splitLock(stored(even, ['mia', 'jonas']), anyone), 'settled');
	assert.equal(
		splitLock(stored(even), (id) => id !== 'aylin'),
		'elsewhere',
	);
	assert.equal(splitLock({ ...stored(even), currency: 'CHF' }, anyone), null);
});

test('a new expense is sent in the currency it was entered in', () => {
	const { body } = expenseRequest({ ...entered, currency: 'JPY' });
	assert.equal(body.currency, 'JPY');
	assert.equal(body.amountCents, 1000);
	assert.notEqual(
		expenseRequest({ ...entered, currency: 'JPY' }).fingerprint,
		expenseRequest(entered).fingerprint,
	);
});

test('typed amounts keep the decimals of their currency through an edit', () => {
	for (const [currency, amountCents] of [
		['JPY', 1250],
		['KWD', 1250],
		['CHF', 1250],
	] as const) {
		for (const language of ['de', 'en'] as const) {
			const text = formatAmountInput(amountCents, currency, language);
			assert.equal(parseAmount(text, currency, language), amountCents, `${currency} ${language}`);
		}
	}
});
