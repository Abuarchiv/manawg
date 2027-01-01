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
	/** Messages that are the confirmed copy of another item, so never of this one. */
	notIds?: string[];
	status: 'sending' | 'failed';
	/** Set while the outcome of a send is unknown; a retry reuses the key. */
	pending: PendingChatSendRequest | null;
	/** Why it failed; not kept across a reload. */
	error?: Message;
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
		...(Array.isArray(value.notIds)
			? { notIds: value.notIds.filter((entry) => typeof entry === 'string') }
			: {}),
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

/**
 * The items as they were stored, without what does not look like one.
 *
 * @public The native app keeps its outbox in a storage of its own.
 */
export function parseOutbox(items: unknown): OutboxItem[] {
	return Array.isArray(items) ? items.map(parseItem).filter((item) => item !== null) : [];
}

export function readOutbox(key: string): OutboxItem[] {
	return parseOutbox(readDraft<{ items?: unknown }>(key)?.items);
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
 * The items the server has already, each with its copy. A send whose answer got lost shows up in the
 * history on the next refresh; each such copy settles exactly one item, so the same text sent twice
 * stays twice.
 */
export function arrivedCopies(
	items: readonly OutboxItem[],
	messages: readonly BubbleMessage[],
	memberId: string,
): Map<string, string> {
	const copies = new Map<string, string>();
	const settled = new Set<string>();
	for (const item of items) {
		const after = messages.findIndex((message) => message.id === item.afterId);
		const copy = messages.find(
			(message, index) =>
				message.senderMemberId === memberId &&
				message.body === item.input.body &&
				!settled.has(message.id) &&
				!item.notIds?.includes(message.id) &&
				(after >= 0 ? index > after : message.createdAt > item.createdAt),
		);
		if (!copy) continue;
		settled.add(copy.id);
		copies.set(item.id, copy.id);
	}
	return copies;
}

/**
 * The items after one was delivered as `messageId`. The others remember that this copy is not
 * theirs, so the same text written twice is sent twice.
 */
export function withoutDelivered<Item extends OutboxItem>(
	items: readonly Item[],
	id: string,
	messageId: string,
): Item[] {
	return items
		.filter((item) => item.id !== id)
		.map((item) => ({ ...item, notIds: [...(item.notIds ?? []), messageId] }));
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
