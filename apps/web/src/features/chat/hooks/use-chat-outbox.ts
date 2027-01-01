import { useCallback, useEffect, useMemo, useRef, useSyncExternalStore } from 'react';
import { subscribeOnline } from '@/core/hooks/use-online-status';
import { useStableCallback } from '@/core/hooks/use-stable-callback';
import { chatOutboxKey } from '@/core/offline/chat-outbox-count';
import type { Message } from '@/shared/i18n/message';
import { haptic } from '@/shared/lib/haptics';
import {
	arrivedCopies,
	type OutboxItem,
	outgoingMessage,
	readOutbox,
	withoutDelivered,
	writeOutbox,
} from '../chat-outbox';
import {
	type ChatMessageInput,
	type PendingChatSend,
	type PendingChatSendRequest,
	type PersistPendingChatSend,
	pendingChatSendIsReplaySafe,
} from '../chat-send';
import type { BubbleMessage, ChatMessageDto } from '../chat-types';

/**
 * One per flat and member, outside the component: a send goes on after the chat is left, and the
 * chat that opens meanwhile must see it instead of sending the same message again.
 */
interface LiveOutbox {
	items: readonly OutboxItem[];
	sending: boolean;
	listeners: Set<() => void>;
	/** Of the chat that is open now, which need not be the one that sent the message. */
	onSent: ((message: ChatMessageDto) => void) | null;
}
const EMPTY: readonly OutboxItem[] = [];
const outboxes = new Map<string, LiveOutbox>();

/** Only in the browser, never while rendering on the server. */
function liveOutbox(key: string): LiveOutbox {
	let outbox = outboxes.get(key);
	if (!outbox) {
		outbox = { items: EMPTY, sending: false, listeners: new Set(), onSent: null };
		outboxes.set(key, outbox);
	}
	return outbox;
}

function show(outbox: LiveOutbox, items: readonly OutboxItem[]): void {
	outbox.items = items;
	for (const listener of outbox.listeners) listener();
}

interface ChatOutboxOptions {
	draftKey: string;
	memberId: string;
	/** The history as the server knows it. */
	messages: readonly BubbleMessage[];
	/** Delivers one message; answers with the server's copy or with the reason it failed. */
	deliver: (
		input: ChatMessageInput,
		pending: PendingChatSend,
		persistPending: PersistPendingChatSend,
	) => Promise<{ message: ChatMessageDto } | { error: Message }>;
	onSent: (message: ChatMessageDto) => void;
}

/**
 * Own messages between "Senden" and the answer of the server. They show at once, go out one after
 * the other and stay as failed bubbles, also across a reload, until they are sent or taken back.
 */
export function useChatOutbox({
	draftKey,
	memberId,
	messages,
	deliver,
	onSent,
}: ChatOutboxOptions) {
	const key = chatOutboxKey(draftKey);
	const items = useSyncExternalStore(
		useCallback(
			(listener) => {
				const { listeners } = liveOutbox(key);
				listeners.add(listener);
				return () => listeners.delete(listener);
			},
			[key],
		),
		() => outboxes.get(key)?.items ?? EMPTY,
		() => EMPTY,
	);
	// A confirmed message keeps the list key of its bubble, so it does not slide in a second time.
	const bubbleKeys = useRef(new Map<string, string>());

	const store = useCallback(
		(next: readonly OutboxItem[]) => {
			show(liveOutbox(key), next);
			return writeOutbox(key, next);
		},
		[key],
	);
	const patch = useCallback(
		(id: string, change: Partial<OutboxItem>) =>
			store(liveOutbox(key).items.map((item) => (item.id === id ? { ...item, ...change } : item))),
		[key, store],
	);
	useEffect(() => {
		const outbox = liveOutbox(key);
		if (!outbox.sending) show(outbox, readOutbox(key));
	}, [key]);
	const showSent = useStableCallback(onSent);
	useEffect(() => {
		const outbox = liveOutbox(key);
		outbox.onSent = showSent;
		return () => {
			if (outbox.onSent === showSent) outbox.onSent = null;
		};
	}, [key, showSent]);

	const drain = useStableCallback(async () => {
		const outbox = liveOutbox(key);
		if (outbox.sending) return;
		outbox.sending = true;
		try {
			for (;;) {
				const item = outbox.items.find((entry) => entry.status === 'sending');
				if (!item) return;
				const result = await deliver(item.input, { current: item.pending }, (pending) =>
					patch(item.id, { pending }),
				);
				if ('error' in result) patch(item.id, { status: 'failed', error: result.error });
				else {
					haptic('medium');
					bubbleKeys.current.set(result.message.id, item.id);
					outbox.onSent?.(result.message);
					store(withoutDelivered(outbox.items, item.id, result.message.id));
				}
			}
		} finally {
			outbox.sending = false;
		}
	});

	const copies = useMemo(
		() => arrivedCopies(items, messages, memberId),
		[items, messages, memberId],
	);
	const waiting = useMemo(() => items.filter((item) => !copies.has(item.id)), [items, copies]);
	// Settled by a copy in the history: the send had arrived although its answer did not.
	useEffect(() => {
		let next = items;
		for (const { id, status } of items) {
			const copyId = copies.get(id);
			if (copyId && status === 'failed') next = withoutDelivered(next, id, copyId);
		}
		if (next !== items) store(next);
	}, [items, copies, store]);

	const retry = useCallback(
		(id: string) => {
			store(
				liveOutbox(key).items.map((item) => {
					if (item.id !== id) return item;
					const { error: _error, ...rest } = item;
					return { ...rest, status: 'sending' };
				}),
			);
			void drain();
		},
		[key, store, drain],
	);
	useEffect(
		() =>
			subscribeOnline(() => {
				const failed = liveOutbox(key).items.filter((item) => item.status === 'failed');
				for (const item of failed) retry(item.id);
			}),
		[key, retry],
	);

	return {
		outgoing: useMemo(
			() => waiting.map((item) => outgoingMessage(item, memberId)),
			[waiting, memberId],
		),
		send: useCallback(
			(input: ChatMessageInput, pending: PendingChatSendRequest | null) => {
				const waitingItems = liveOutbox(key).items;
				const item: OutboxItem = {
					id: `outgoing-${Date.now()}-${waitingItems.length}`,
					input,
					createdAt: new Date().toISOString(),
					afterId: messages.at(-1)?.id ?? null,
					status: 'sending',
					// Only the very same message may reuse the key of an earlier, uncertain send.
					pending: pending?.fingerprint === JSON.stringify(input) ? pending : null,
				};
				store([...waitingItems, item]);
				void drain();
			},
			[key, messages, store, drain],
		),
		retry,
		/** Removes a failed message and hands it back to the composer. */
		takeBack: useCallback(
			(id: string): OutboxItem | null => {
				const { items: current } = liveOutbox(key);
				const item = current.find((entry) => entry.id === id);
				if (!item) return null;
				store(current.filter((entry) => entry.id !== id));
				// Past the safe window the old key is refused for good; sending it again is a choice now.
				return item.pending && !pendingChatSendIsReplaySafe(item.pending)
					? { ...item, pending: null }
					: item;
			},
			[key, store],
		),
		bubbleKey: useCallback(
			(messageId: string) => bubbleKeys.current.get(messageId) ?? messageId,
			[],
		),
	};
}
