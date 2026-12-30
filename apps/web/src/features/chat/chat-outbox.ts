import { readDraft, removeDraft, writeDraft } from '@/core/offline/drafts';
import { isRecord } from '@/core/utils/is-record';
import type { Message } from '@/shared/i18n/message';
import { parsePendingSend } from './chat-draft';
import type { ChatMessageInput, PendingChatSendRequest } from './chat-send';
import type { BubbleMessage } from './chat-types';

/** A message on its way to the server. It keeps its bubble until the server has it. */
export interface OutboxItem {
	/** Made up on this device; the server gives the message its own id. */
	id: string;
	input: ChatMessageInput;
	createdAt: string;
	/** The newest message when this one was written: its confirmed copy comes after that. */
	afterId: string | null;
	status: 'sending' | 'failed';
	/** Set while the outcome of a send is unknown; a retry reuses the key. */
	pending: PendingChatSendRequest | null;
	/** Why it failed; not kept across a reload. */
	error?: Message;
}

export function outboxKey(draftKey: string): string {
	return `${draftKey}:outbox`;
}

function parseItem(value: unknown): OutboxItem | null {
	if (!isRecord(value) || !isRecord(value.input)) return null;
	const { id, createdAt, afterId, input } = value;
	if (typeof id !== 'string' || typeof createdAt !== 'string' || typeof input.body !== 'string') {
		return null;
	}
	return {
		id,
		createdAt,
		afterId: typeof afterId === 'string' ? afterId : null,
		input: {
			body: input.body,
			mentionMemberIds: Array.isArray(input.mentionMemberIds)
				? input.mentionMemberIds.filter((entry) => typeof entry === 'string')
				: [],
			replyToMessageId: typeof input.replyToMessageId === 'string' ? input.replyToMessageId : null,
		},
		// Whatever was in flight when the page closed has an unknown outcome.
		status: 'failed',
		pending: parsePendingSend(value.pending),
	};
}

export function readOutbox(key: string): OutboxItem[] {
	const items = readDraft<{ items?: unknown }>(key)?.items;
	return Array.isArray(items) ? items.map(parseItem).filter((item) => item !== null) : [];
}

/** Stores the items; false when the browser refused it. */
export function writeOutbox(key: string, items: readonly OutboxItem[]): boolean {
	if (items.length === 0) {
		removeDraft(key);
		return true;
	}
	return writeDraft(key, { items: items.map(({ error: _error, ...item }) => item) });
}

/**
 * The items the server does not have yet. A send whose answer got lost shows up in the history on
 * the next refresh; each such copy settles exactly one item, so the same text sent twice stays twice.
 */
export function unsentItems(
	items: readonly OutboxItem[],
	messages: readonly BubbleMessage[],
	memberId: string,
): OutboxItem[] {
	const settled = new Set<string>();
	return items.filter((item) => {
		const after = messages.findIndex((message) => message.id === item.afterId);
		const copy = messages.find(
			(message, index) =>
				message.senderMemberId === memberId &&
				message.body === item.input.body &&
				!settled.has(message.id) &&
				(after >= 0 ? index > after : message.createdAt > item.createdAt),
		);
		if (copy) settled.add(copy.id);
		return !copy;
	});
}

/**
 * The items after one was delivered as `messageId`. Those that never went out can only arrive after
 * it, so the same text written twice does not take the delivered copy for its own.
 */
export function withoutDelivered(
	items: readonly OutboxItem[],
	id: string,
	messageId: string,
): OutboxItem[] {
	return items
		.filter((item) => item.id !== id)
		.map((item) => (item.pending ? item : { ...item, afterId: messageId }));
}

export function outgoingMessage(item: OutboxItem, memberId: string): BubbleMessage {
	return {
		id: item.id,
		senderMemberId: memberId,
		kind: 'text',
		body: item.input.body,
		imageUrl: null,
		createdAt: item.createdAt,
		editedAt: null,
		deletedAt: null,
		replyToMessageId: item.input.replyToMessageId,
		outgoing: { status: item.status, ...(item.error ? { error: item.error } : {}) },
	};
}
