import assert from 'node:assert/strict';
import { test } from 'node:test';
import { arrivedCopies, type OutboxItem, withoutDelivered } from './chat-outbox';
import type { BubbleMessage } from './chat-types';

const item = (id: string, body: string, afterId: string | null = 'm1'): OutboxItem => ({
	id,
	input: { body, mentionMemberIds: [], replyToMessageId: null },
	createdAt: '2026-12-23T10:00:00.000Z',
	afterId,
	status: 'failed',
	pending: null,
});
const message = (
	id: string,
	body: string,
	senderMemberId = 'me',
	createdAt = '2026-12-23T10:00:01.000Z',
): BubbleMessage => ({
	id,
	senderMemberId,
	kind: 'text',
	body,
	imageUrl: null,
	createdAt,
	editedAt: null,
	deletedAt: null,
	replyToMessageId: null,
});
/** The ids of what the server does not have yet. */
const unsent = (items: readonly OutboxItem[], history: readonly BubbleMessage[]) => {
	const copies = arrivedCopies(items, history, 'me');
	return items.map((entry) => entry.id).filter((id) => !copies.has(id));
};

test('a send that reached the server although its answer got lost leaves the outbox', () => {
	const history = [message('m1', 'ok'), message('m2', 'ok')];
	assert.deepEqual(unsent([item('a', 'ok')], history), []);
});

test('the same text from earlier or from someone else settles nothing', () => {
	const history = [message('m1', 'ok'), message('m2', 'ok', 'leo')];
	assert.deepEqual(unsent([item('a', 'ok')], history), ['a']);
	const older = [message('m9', 'ok', 'me', '2026-12-23T09:00:00.000Z')];
	assert.deepEqual(unsent([item('a', 'ok', 'gone')], older), ['a']);
});

test('one copy settles one of two equal messages', () => {
	const history = [message('m1', 'Hallo'), message('m2', 'ok')];
	assert.deepEqual(unsent([item('a', 'ok'), item('b', 'ok')], history), ['b']);
});

test('a message written twice in a row does not take the delivered first one for its own', () => {
	const history = [message('m1', 'Hallo'), message('m2', 'ok')];
	// Also when the outcome of the second send is unknown: m2 is the answer to the first one.
	const pending = { fingerprint: 'b', key: 'k', createdAtMs: null };
	for (const second of [item('b', 'ok'), { ...item('b', 'ok'), pending }]) {
		const left = withoutDelivered([item('a', 'ok'), second], 'a', 'm2');
		assert.deepEqual(unsent(left, history), ['b']);
		// Its own copy still settles it.
		assert.deepEqual(unsent(left, [...history, message('m3', 'ok')]), []);
	}
});
