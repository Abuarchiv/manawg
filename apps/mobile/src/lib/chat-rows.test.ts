import assert from 'node:assert/strict';
import test from 'node:test';
import type { BubbleMessage } from '@/features/chat/chat-types';
import { chatRows } from '~/lib/chat-rows';

const message = (id: string, minute: number, more: Partial<BubbleMessage> = {}): BubbleMessage => ({
	id,
	senderMemberId: 'mina',
	kind: 'text',
	body: id,
	imageUrl: null,
	// Local time, as the days of the history are those of the phone.
	createdAt: new Date(2026, 11, 28, 12, minute).toISOString(),
	editedAt: null,
	deletedAt: null,
	replyToMessageId: null,
	...more,
});
const notice = (id: string, minute: number, more: Partial<BubbleMessage> = {}) =>
	message(id, minute, {
		kind: 'system',
		senderMemberId: null,
		systemKind: 'expense.created',
		systemPayload: { actorMemberId: 'leo' },
		...more,
	});
const rows = (messages: BubbleMessage[], firstUnreadId: string | null = null, more = false) =>
	chatRows(messages, {
		names: ['Mina', 'Leo'],
		viewerId: 'me',
		firstUnreadId,
		hasMoreOlder: more,
	});
const runs = (list: ReturnType<typeof rows>) =>
	list
		.map((row) => `${row.startsRun ? '[' : ''}${row.message.id}${row.endsRun ? ']' : ''}`)
		.join('');

test('messages of one person within minutes stand together, up to a new day or the unread line', () => {
	assert.equal(runs(rows([message('a', 0), message('b', 4), message('c', 10)])), '[ab][c]');
	assert.equal(
		runs(rows([message('a', 0), message('b', 1, { senderMemberId: 'leo' }), message('c', 2)])),
		'[a][b][c]',
	);
	assert.equal(runs(rows([message('a', 0), message('b', 1)], 'b')), '[a][b]');
	const midnight = rows([message('a', 12 * 60 - 1), message('b', 12 * 60 + 1)]);
	assert.equal(runs(midnight), '[a][b]');
	assert.deepEqual(
		midnight.map((row) => row.day?.getDate()),
		[28, 29],
	);
});

test('the unread line counts what others wrote and did, and no number without its beginning', () => {
	const list = [
		message('a', 0),
		message('b', 1),
		message('own', 2, { senderMemberId: 'me' }),
		message('gone', 3, { deletedAt: 'x', body: null }),
		notice('n', 4),
		notice('mine', 5, { systemPayload: { actorMemberId: 'me' } }),
	];
	assert.deepEqual(rows(list, 'b').find((row) => row.unread)?.unread, { count: 2 });
	assert.deepEqual(rows(list, 'a', true)[0]?.unread, { count: null });
	assert.equal(
		rows(list).some((row) => row.unread),
		false,
	);
});

test('a withdrawn notice leaves no trace, and only the first two of a row are posters', () => {
	const list = [
		notice('a', 0),
		notice('gone', 1, { deletedAt: 'x' }),
		notice('b', 2),
		notice('c', 3),
	];
	assert.deepEqual(
		rows(list).map((row) => [row.message.id, row.compact]),
		[
			['a', false],
			['b', false],
			['c', true],
		],
	);
});
