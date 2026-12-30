import assert from 'node:assert/strict';
import { test } from 'node:test';
import { type OutboxItem, unsentItems, withoutDelivered } from './chat-outbox';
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
const ids = (items: readonly OutboxItem[]) => items.map((entry) => entry.id);

test('a send that reached the server although its answer got lost leaves the outbox', () => {
	const history = [message('m1', 'ok'), message('m2', 'ok')];
	assert.deepEqual(ids(unsentItems([item('a', 'ok')], history, 'me')), []);
});

test('the same text from earlier or from someone else settles nothing', () => {
	const history = [message('m1', 'ok'), message('m2', 'ok', 'leo')];
	assert.deepEqual(ids(unsentItems([item('a', 'ok')], history, 'me')), ['a']);
	const older = [message('m9', 'ok', 'me', '2026-12-23T09:00:00.000Z')];
	assert.deepEqual(ids(unsentItems([item('a', 'ok', 'gone')], older, 'me')), ['a']);
});

test('one copy settles one of two equal messages', () => {
	const history = [message('m1', 'Hallo'), message('m2', 'ok')];
	assert.deepEqual(ids(unsentItems([item('a', 'ok'), item('b', 'ok')], history, 'me')), ['b']);
});

test('a message written twice in a row does not take the delivered first one for its own', () => {
	const left = withoutDelivered([item('a', 'ok'), item('b', 'ok')], 'a', 'm2');
	const history = [message('m1', 'Hallo'), message('m2', 'ok')];
	assert.deepEqual(ids(unsentItems(left, history, 'me')), ['b']);
	// One whose outcome is unknown may be the copy that arrived earlier.
	const unknown = {
		...item('c', 'ok'),
		pending: { fingerprint: 'c', key: 'k', createdAtMs: null },
	};
	assert.equal(withoutDelivered([item('a', 'ok'), unknown], 'a', 'm2')[0]?.afterId, 'm1');
});
