import AsyncStorage from '@react-native-async-storage/async-storage';
import {
	type Dispatch,
	type SetStateAction,
	useCallback,
	useEffect,
	useMemo,
	useRef,
	useState,
} from 'react';
import { NETWORK_ERROR_CODE } from '@/core/http/error-codes';
import { chatOutboxKey } from '@/core/offline/chat-outbox-count';
import { parsePendingSend } from '@/features/chat/chat-draft';
import {
	arrivedCopies,
	type OutboxItem,
	outgoingMessage,
	parseOutbox,
	withoutDelivered,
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

/** What the phone kept. Whatever was still on its way when the app was closed goes out again as well. */
function restore(stored: string | null): Item[] {
	const raw: unknown = JSON.parse(stored ?? '[]');
	const waits = new Set(
		(Array.isArray(raw) ? raw : [])
			.filter((entry) => entry?.offline === true || entry?.status === 'sending')
			.map((entry) => entry.id),
	);
	return parseOutbox(raw).map((item) => (waits.has(item.id) ? { ...item, offline: true } : item));
}

const PREFIX = 'manawg:chat:';

/** Nothing of a flat that was left, or of a session that is over, stays on the phone. */
export async function forgetOutbox(memberId = ''): Promise<void> {
	const keys = await AsyncStorage.getAllKeys();
	await Promise.all(
		keys
			.filter((key) => key.startsWith(PREFIX + memberId))
			.map((key) => AsyncStorage.removeItem(key)),
	);
}

/** What is typed but not sent outlasts the app, as on the web. `paused` while the field holds an edit. */
export function useChatDraft(
	memberId: string,
	text: string,
	setText: Dispatch<SetStateAction<string>>,
	paused: boolean,
) {
	const key = `${PREFIX}${memberId}:draft`;
	const loaded = useRef(false);
	useEffect(() => {
		void AsyncStorage.getItem(key)
			.catch(() => null)
			.then((saved) => {
				loaded.current = true;
				if (saved) setText((typed) => typed || saved);
			});
	}, [key, setText]);
	useEffect(() => {
		if (!loaded.current || paused) return;
		void (text ? AsyncStorage.setItem(key, text) : AsyncStorage.removeItem(key)).catch(() => {});
	}, [key, text, paused]);
}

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
	const key = chatOutboxKey(PREFIX + flat.memberId);
	const [items, setItems] = useState<readonly Item[]>([]);
	const latest = useRef(items);
	const loaded = useRef(false);
	const sending = useRef(false);
	/** Of a message that came back to the field and may have reached the server after all. */
	const uncertain = useRef<PendingChatSendRequest | null>(null);
	/** False once another flat is open or nobody is signed in: the list belongs to the next room. */
	const alive = useRef(true);
	useEffect(() => {
		alive.current = true;
		return () => {
			alive.current = false;
		};
	}, []);
	// A confirmed message keeps the list key of its bubble, so it does not come in a second time.
	const [firstIds, setFirstIds] = useState<ReadonlyMap<string, string>>(new Map());

	const store = useCallback(
		(next: readonly Item[]) => {
			if (!alive.current) return;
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
	const keepUncertain = useCallback(
		(pending: PendingChatSendRequest | null) => {
			uncertain.current = pending;
			// The words outlast the app as a draft, so their key does too.
			void (
				pending
					? AsyncStorage.setItem(`${key}:taken-back`, JSON.stringify(pending))
					: AsyncStorage.removeItem(`${key}:taken-back`)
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
		void AsyncStorage.getItem(`${key}:taken-back`)
			.then((saved) => {
				if (active) uncertain.current ??= parsePendingSend(JSON.parse(saved ?? 'null'));
			})
			.catch(() => {});
		void AsyncStorage.getItem(key)
			.then(restore)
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
			while (alive.current) {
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
						// Too old to be sent under its key; the next try goes out as a new message.
						...(result.code === 'replay_expired' && { pending: null }),
					});
				} else {
					setFirstIds((ids) => new Map(ids).set(result.id, item.id));
					store(withoutDelivered(latest.current, item.id, result.id));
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

	const copies = useMemo(
		() => arrivedCopies(items, messages, flat.memberId),
		[items, messages, flat.memberId],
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

	return {
		outgoing: useMemo(
			() => waiting.map((item) => outgoingMessage(item, flat.memberId)),
			[waiting, flat.memberId],
		),
		/** Goes out by itself, so nobody has to do anything about it. */
		waits: (id: string) => items.some((item) => item.id === id && item.offline === true),
		send: useCallback(
			(input: ChatMessageInput) => {
				const now = Date.now();
				const pending = uncertain.current;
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
				if (pending) keepUncertain(null);
				void drain();
			},
			[messages, store, drain, keepUncertain],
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
				if (!item) return undefined;
				store(latest.current.filter((entry) => entry.id !== id));
				keepUncertain(item.pending);
				return item;
			},
			[store, keepUncertain],
		),
		rowKey: useCallback((messageId: string) => firstIds.get(messageId) ?? messageId, [firstIds]),
	};
}
