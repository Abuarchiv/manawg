import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { subscribeOnline } from '@/core/hooks/use-online-status';
import { useStableCallback } from '@/core/hooks/use-stable-callback';
import type { Message } from '@/shared/i18n/message';
import { haptic } from '@/shared/lib/haptics';
import {
	arrivedCopies,
	type OutboxItem,
	outboxKey,
	outgoingMessage,
	readOutbox,
	withoutDelivered,
	writeOutbox,
} from '../chat-outbox';
import type {
	ChatMessageInput,
	PendingChatSend,
	PendingChatSendRequest,
	PersistPendingChatSend,
} from '../chat-send';
import type { BubbleMessage } from '../chat-types';

interface ChatOutboxOptions {
	draftKey: string;
	memberId: string;
	/** The history as the server knows it. */
	messages: readonly BubbleMessage[];
	/** Delivers one message; answers with its server id or with the reason it failed. */
	deliver: (
		input: ChatMessageInput,
		pending: PendingChatSend,
		persistPending: PersistPendingChatSend,
	) => Promise<{ id: string } | { error: Message }>;
}

/**
 * Own messages between "Senden" and the answer of the server. They show at once, go out one after
 * the other and stay as failed bubbles, also across a reload, until they are sent or taken back.
 */
export function useChatOutbox({ draftKey, memberId, messages, deliver }: ChatOutboxOptions) {
	const key = outboxKey(draftKey);
	const [items, setItems] = useState<readonly OutboxItem[]>([]);
	const itemsRef = useRef(items);
	const sendingRef = useRef(false);
	// A confirmed message keeps the list key of its bubble, so it does not slide in a second time.
	const bubbleKeys = useRef(new Map<string, string>());

	const store = useCallback(
		(next: readonly OutboxItem[]) => {
			itemsRef.current = next;
			setItems(next);
			return writeOutbox(key, next);
		},
		[key],
	);
	const patch = useCallback(
		(id: string, change: Partial<OutboxItem>) =>
			store(itemsRef.current.map((item) => (item.id === id ? { ...item, ...change } : item))),
		[store],
	);
	useEffect(() => {
		const saved = readOutbox(key);
		itemsRef.current = saved;
		setItems(saved);
	}, [key]);

	const drain = useStableCallback(async () => {
		if (sendingRef.current) return;
		sendingRef.current = true;
		try {
			for (;;) {
				const item = itemsRef.current.find((entry) => entry.status === 'sending');
				if (!item) return;
				const result = await deliver(item.input, { current: item.pending }, (pending) =>
					patch(item.id, { pending }),
				);
				if ('error' in result) patch(item.id, { status: 'failed', error: result.error });
				else {
					haptic('medium');
					bubbleKeys.current.set(result.id, item.id);
					store(withoutDelivered(itemsRef.current, item.id, result.id));
				}
			}
		} finally {
			sendingRef.current = false;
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
				itemsRef.current.map((item) => {
					if (item.id !== id) return item;
					const { error: _error, ...rest } = item;
					return { ...rest, status: 'sending' };
				}),
			);
			void drain();
		},
		[store, drain],
	);
	useEffect(
		() =>
			subscribeOnline(() => {
				const failed = itemsRef.current.filter((item) => item.status === 'failed');
				for (const item of failed) retry(item.id);
			}),
		[retry],
	);

	return {
		outgoing: useMemo(
			() => waiting.map((item) => outgoingMessage(item, memberId)),
			[waiting, memberId],
		),
		send: useCallback(
			(input: ChatMessageInput, pending: PendingChatSendRequest | null) => {
				const item: OutboxItem = {
					id: `outgoing-${Date.now()}-${itemsRef.current.length}`,
					input,
					createdAt: new Date().toISOString(),
					afterId: messages.at(-1)?.id ?? null,
					status: 'sending',
					// Only the very same message may reuse the key of an earlier, uncertain send.
					pending: pending?.fingerprint === JSON.stringify(input) ? pending : null,
				};
				store([...itemsRef.current, item]);
				void drain();
			},
			[messages, store, drain],
		),
		retry,
		/** Removes a failed message and hands it back to the composer. */
		takeBack: useCallback(
			(id: string): OutboxItem | null => {
				const item = itemsRef.current.find((entry) => entry.id === id) ?? null;
				if (item) store(itemsRef.current.filter((entry) => entry.id !== id));
				return item;
			},
			[store],
		),
		bubbleKey: useCallback(
			(messageId: string) => bubbleKeys.current.get(messageId) ?? messageId,
			[],
		),
	};
}
