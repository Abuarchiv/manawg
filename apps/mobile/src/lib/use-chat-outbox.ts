import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { NETWORK_ERROR_CODE } from '@/core/http/error-codes';
import {
	type OutboxItem,
	outboxKey,
	outgoingMessage,
	parseOutbox,
	unsentItems,
} from '@/features/chat/chat-outbox';
import type {
	ChatMessageInput,
	PendingChatSend,
	PendingChatSendRequest,
	PersistPendingChatSend,
} from '@/features/chat/chat-send';
import type { BubbleMessage } from '@/features/chat/chat-types';
import type { Message } from '@/shared/i18n/message';
import type { Flat } from '~/lib/session';

type Delivered = { id: string } | { code: string; error: Message };

/** `offline` marks what failed only for want of a connection; it goes out once there is one. */
type Item = OutboxItem & { offline?: boolean };

/**
 * Own messages between the tap on "send" and the answer of the server, as `useChatOutbox` of the web
 * app keeps them: they show at once, go out one after the other and stay, also after the app was
 * closed, until they are sent or taken back.
 */
export function useChatOutbox({
	flat,
	messages,
	deliver,
}: {
	flat: Flat;
	/** The history as the server knows it. */
	messages: readonly BubbleMessage[];
	deliver: (
		input: ChatMessageInput,
		pending: PendingChatSend,
		persistPending: PersistPendingChatSend,
	) => Promise<Delivered>;
}) {
	const key = outboxKey(`manawg:chat:${flat.code}:${flat.memberId}`);
	const [items, setItems] = useState<readonly Item[]>([]);
	const latest = useRef(items);
	const loaded = useRef(false);
	const sending = useRef(false);
	// A confirmed message keeps the list key of its bubble, so it does not come in a second time.
	const [firstIds, setFirstIds] = useState<ReadonlyMap<string, string>>(new Map());

	const store = useCallback(
		(next: readonly Item[]) => {
			latest.current = next;
			setItems(next);
			if (!loaded.current) return;
			const saved = next.map(({ error: _error, ...item }) => item);
			void (
				saved.length > 0
					? AsyncStorage.setItem(key, JSON.stringify(saved))
					: AsyncStorage.removeItem(key)
			).catch(() => {});
		},
		[key],
	);
	const patch = useCallback(
		(id: string, change: Partial<Item>) =>
			store(latest.current.map((item) => (item.id === id ? { ...item, ...change } : item))),
		[store],
	);

	useEffect(() => {
		let active = true;
		void AsyncStorage.getItem(key)
			.then((stored) => parseOutbox(JSON.parse(stored ?? '[]')))
			.catch(() => [])
			.then((saved) => {
				if (!active) return;
				loaded.current = true;
				// Something may have been sent before the storage answered.
				store([...saved, ...latest.current]);
			});
		return () => {
			active = false;
		};
	}, [key, store]);

	const drain = useCallback(async () => {
		if (sending.current) return;
		sending.current = true;
		try {
			for (;;) {
				const item = latest.current.find((entry) => entry.status === 'sending');
				if (!item) return;
				const result = await deliver(item.input, { current: item.pending }, (pending) => {
					patch(item.id, { pending });
					return true;
				});
				if ('error' in result) {
					patch(item.id, {
						status: 'failed',
						error: result.error,
						offline: result.code === NETWORK_ERROR_CODE,
					});
				} else {
					setFirstIds((ids) => new Map(ids).set(result.id, item.id));
					store(latest.current.filter((entry) => entry.id !== item.id));
				}
			}
		} finally {
			sending.current = false;
		}
	}, [deliver, patch, store]);

	const retry = useCallback(
		(...ids: string[]) => {
			store(
				latest.current.map((item) => {
					if (!ids.includes(item.id)) return item;
					const { error: _error, offline: _offline, ...rest } = item;
					return { ...rest, status: 'sending' };
				}),
			);
			void drain();
		},
		[store, drain],
	);

	const waiting = useMemo(
		() => unsentItems(items, messages, flat.memberId),
		[items, messages, flat.memberId],
	);
	// Settled by a copy in the history: the send had arrived although its answer did not.
	useEffect(() => {
		const settled = items.filter((item) => item.status === 'failed' && !waiting.includes(item));
		if (settled.length > 0) store(items.filter((item) => !settled.includes(item)));
	}, [items, waiting, store]);

	return {
		outgoing: useMemo(
			() => waiting.map((item) => outgoingMessage(item, flat.memberId)),
			[waiting, flat.memberId],
		),
		/** Goes out by itself, so nobody has to do anything about it. */
		waits: (id: string) => items.some((item) => item.id === id && item.offline === true),
		send: useCallback(
			(input: ChatMessageInput, pending: PendingChatSendRequest | null) => {
				const now = Date.now();
				const item: Item = {
					id: `outgoing-${now}-${latest.current.length}`,
					input,
					createdAt: new Date(now).toISOString(),
					afterId: messages.at(-1)?.id ?? null,
					status: 'sending',
					// Only the very same message may reuse the key of an earlier, uncertain send.
					pending: pending?.fingerprint === JSON.stringify(input) ? pending : null,
				};
				store([...latest.current, item]);
				void drain();
			},
			[messages, store, drain],
		),
		retry,
		/** The server answers again: what failed for want of a connection goes out. */
		retryOffline: useCallback(() => {
			const ids = latest.current.filter((item) => item.offline).map((item) => item.id);
			if (ids.length > 0) retry(...ids);
		}, [retry]),
		/** Removes a failed message and hands it back to the field. */
		takeBack: useCallback(
			(id: string): OutboxItem | undefined => {
				const item = latest.current.find((entry) => entry.id === id);
				if (item) store(latest.current.filter((entry) => entry.id !== id));
				return item;
			},
			[store],
		),
		rowKey: useCallback((messageId: string) => firstIds.get(messageId) ?? messageId, [firstIds]),
	};
}
