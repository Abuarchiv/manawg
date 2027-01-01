import { useQueryClient } from '@tanstack/react-query';
import { randomUUID } from 'expo-crypto';
import { useIsFocused } from 'expo-router';
import {
	type Dispatch,
	type SetStateAction,
	useCallback,
	useEffect,
	useMemo,
	useRef,
	useState,
} from 'react';
import { AppState } from 'react-native';
import { explainChatError } from '@/features/chat/chat-errors';
import {
	type ChatReadMarker,
	findFirstUnreadId,
	mergePagedMessagesById,
	mergePagedReactions,
	mergeQuotedMessages,
} from '@/features/chat/chat-pure';
import { summarizeReactions } from '@/features/chat/chat-reactions';
import {
	CHAT_PAGE_SIZE,
	type ChatRefresher,
	createChatRefresher,
} from '@/features/chat/chat-refresh';
import {
	type ChatMessageInput,
	type PendingChatSend,
	type PersistPendingChatSend,
	postChatMessage,
} from '@/features/chat/chat-send';
import type { ChatMessageDto, ChatReactionRow } from '@/features/chat/chat-types';
import type { ChatUnreadCountResponse } from '@/features/chat/chat-unread-count';
import { useChatReactions } from '@/features/chat/hooks/use-chat-reactions';
import type { Message } from '@/shared/i18n/message';
import { api, apiResult, errorCode } from '~/lib/api';
import { CHAT_UNREAD, flatKey, flatPath } from '~/lib/queries';
import type { Flat } from '~/lib/session';

const POLL_MS = 8_000;
/** Once nobody wrote or typed for a while, only every fourth round asks the server. */
const QUIET_POLL_MS = 30_000;
const QUIET_AFTER_MS = 2 * 60_000;

/**
 * Keeps what is there when an answer brings the same again; otherwise every round would draw the
 * whole history anew.
 */
const settle =
	<T>(set: Dispatch<SetStateAction<T>>) =>
	(update: (current: T) => T) =>
		set((current) => {
			const next = update(current);
			return JSON.stringify(next) === JSON.stringify(current) ? current : next;
		});

/** True while the chat is on screen and the app in front; a notification centre pulled down is fine. */
function useOnScreen(): boolean {
	const focused = useIsFocused();
	const [inFront, setInFront] = useState(AppState.currentState !== 'background');
	useEffect(() => {
		const app = AppState.addEventListener('change', (status) =>
			setInFront(status !== 'background'),
		);
		return () => app.remove();
	}, []);
	return focused && inFront;
}

/**
 * Messages, reactions and read state of the flat's chat, on the logic of `useChatRoom` in the web
 * app. It asks the server only while the chat is on screen, and each visit places the line in front
 * of the unread messages anew.
 */
export function useChatRoom(flat: Flat) {
	const client = useQueryClient();
	const onScreen = useOnScreen();
	const { memberId } = flat;
	const messagesUrl = flatPath(flat, 'chat/messages');
	const readUrl = flatPath(flat, 'chat/read');
	const unreadKey = useMemo(() => flatKey(flat, CHAT_UNREAD), [flat]);

	const [messages, setMessages] = useState<ChatMessageDto[]>([]);
	const [quoted, setQuoted] = useState<ChatMessageDto[]>([]);
	const [reactionRows, setReactionRows] = useState<ChatReactionRow[]>([]);
	const [reads, setReads] = useState<ChatReadMarker[]>([]);
	const [hasMoreOlder, setHasMoreOlder] = useState(false);
	const [loaded, setLoaded] = useState(false);
	/** The history is from this visit and not from the one before. */
	const [fresh, setFresh] = useState(false);
	const [refreshError, setRefreshError] = useState(false);
	const [older, setOlder] = useState<'idle' | 'loading' | 'failed'>('idle');
	const [firstUnreadId, setFirstUnreadId] = useState<string | null>(null);
	/** Counts the answers, for whoever waits for the connection. */
	const [answers, setAnswers] = useState(0);

	const latest = useRef(messages);
	const refresher = useRef<ChatRefresher | null>(null);
	const livelyAt = useRef(0);
	const loadingOlder = useRef(false);
	/** Sent from here and not in an answer yet. */
	const appended = useRef<ReadonlySet<string>>(new Set());
	const newestId = messages.at(-1)?.id;
	useEffect(() => {
		latest.current = messages;
	}, [messages]);
	useEffect(() => {
		if (newestId) livelyAt.current = Date.now();
	}, [newestId]);

	const { react, unreact, tracker } = useChatReactions({
		encodedShareCode: encodeURIComponent(flat.code),
		memberId,
		setReactionRows,
		request: apiResult,
		createKey: randomUUID,
	});

	const refresh = useCallback(async () => {
		const ok = (await refresher.current?.refresh()) ?? false;
		if (ok) setAnswers((count) => count + 1);
		return ok;
	}, []);

	useEffect(() => {
		if (!onScreen) return;
		const visit = createChatRefresher({
			messagesUrl,
			memberId,
			fetchJson: apiResult,
			getMessages: () => latest.current,
			reactions: tracker,
			setRefreshError,
			// Called only with an answer that counts; one that came too late does not get here.
			setMessages: (update) => {
				// Behind an old history, an own message would pass for the point up to which it is complete.
				const own = appended.current;
				appended.current = new Set();
				settle(setMessages)((current) => {
					const before = current.filter(({ id }) => !own.has(id));
					const next = update(before);
					return next === before ? current : next;
				});
				setLoaded(true);
				setFresh(true);
			},
			setQuoted,
			setReactionRows: settle(setReactionRows),
			setHasMoreOlder,
			setReads: settle(setReads),
			onReadMarker: (marker, page) => setFirstUnreadId(findFirstUnreadId(page, marker, memberId)),
		});
		refresher.current = visit;
		livelyAt.current = Date.now();
		let askedAt = Date.now();
		void refresh();
		const timer = setInterval(() => {
			const now = Date.now();
			const quiet = now - livelyAt.current >= QUIET_AFTER_MS;
			if (quiet && now - askedAt < QUIET_POLL_MS - POLL_MS / 2) return;
			askedAt = now;
			void refresh();
		}, POLL_MS);
		return () => {
			clearInterval(timer);
			// An answer that is still on its way belongs to this visit.
			visit.invalidate();
			refresher.current = null;
			setFirstUnreadId(null);
			setFresh(false);
		};
	}, [onScreen, messagesUrl, memberId, tracker, refresh]);

	const loadOlder = useCallback(async () => {
		const oldest = latest.current[0];
		if (loadingOlder.current || !oldest) return;
		loadingOlder.current = true;
		setOlder('loading');
		try {
			const page = await api<{
				messages: ChatMessageDto[];
				quoted?: ChatMessageDto[];
				reactions: ChatReactionRow[];
			}>(
				flatPath(
					flat,
					`chat/messages?limit=${CHAT_PAGE_SIZE}&before=${encodeURIComponent(oldest.createdAt)}&beforeId=${encodeURIComponent(oldest.id)}`,
				),
				{ memberId },
			);
			setMessages((prev) => mergePagedMessagesById(page.messages, prev));
			setQuoted((prev) => mergeQuotedMessages(prev, page.quoted ?? []));
			setReactionRows((prev) => mergePagedReactions(page.reactions, prev));
			setHasMoreOlder(page.messages.length >= CHAT_PAGE_SIZE);
			setOlder('idle');
		} catch {
			setOlder('failed');
		} finally {
			loadingOlder.current = false;
		}
	}, [flat, memberId]);

	const deliver = useCallback(
		async (
			input: ChatMessageInput,
			pending: PendingChatSend,
			persistPending: PersistPendingChatSend,
		): Promise<{ id: string } | { code: string; error: Message }> => {
			const result = await postChatMessage(input, {
				messagesUrl,
				memberId,
				pending,
				persistPending,
				createKey: randomUUID,
				request: apiResult,
			});
			if (!result.ok) {
				if (result.reason === 'rejected')
					return { code: result.error, error: explainChatError('send', result.error) };
				const expired = result.reason === 'replay_expired';
				return {
					code: result.reason,
					error: { key: expired ? 'chat.errors.replayExpired' : 'chat.errors.keyUnavailable' },
				};
			}
			const sent = result.message;
			refresher.current?.invalidate();
			appended.current = new Set([...appended.current, sent.id]);
			setMessages((prev) =>
				prev.some((message) => message.id === sent.id)
					? prev.map((message) => (message.id === sent.id ? sent : message))
					: [...prev, sent],
			);
			void refresh();
			return { id: sent.id };
		},
		[messagesUrl, memberId, refresh],
	);

	/** Changes one message on the server and then here; resolves with the reason when it failed. */
	const change = useCallback(
		async (
			action: 'edit' | 'delete',
			messageId: string,
			body?: string,
		): Promise<Message | null> => {
			try {
				const url = flatPath(flat, `chat/messages/${messageId}`);
				await (action === 'edit'
					? api(url, { method: 'PATCH', memberId, body: { body } })
					: api(url, { method: 'DELETE', memberId }));
			} catch (error) {
				return explainChatError(action, errorCode(error));
			}
			refresher.current?.invalidate();
			const now = new Date().toISOString();
			setMessages((prev) =>
				prev.map((message) => {
					if (message.id !== messageId) return message;
					return action === 'edit'
						? { ...message, body: body ?? null, editedAt: now }
						: { ...message, body: null, imageUrl: null, deletedAt: now };
				}),
			);
			return null;
		},
		[flat, memberId],
	);

	const readId = useRef<string | null>(null);
	/** Tells the server that the newest message was seen, once per message. */
	const markRead = useCallback(async () => {
		const id = latest.current.at(-1)?.id;
		if (!id || readId.current === id) return;
		readId.current = id;
		try {
			await api(readUrl, { method: 'POST', body: { lastReadMessageId: id }, memberId });
		} catch {
			// Nobody has to act on a lost receipt: the next answer brings the messages again.
			if (readId.current === id) readId.current = null;
			return;
		}
		// A count that is still on its way is from before.
		await client.cancelQueries({ queryKey: unreadKey });
		client.setQueryData<ChatUnreadCountResponse>(unreadKey, {
			count: 0,
			exactCount: 0,
			overflow: false,
		});
	}, [readUrl, memberId, client, unreadKey]);

	return {
		onScreen,
		messages,
		quoted,
		reads,
		reactions: useMemo(() => summarizeReactions(reactionRows, memberId), [reactionRows, memberId]),
		firstUnreadId,
		hasMoreOlder,
		older,
		loaded,
		fresh,
		refreshError,
		answers,
		refresh,
		loadOlder,
		deliver,
		change,
		react,
		unreact,
		markRead,
		/** Typing keeps the short interval. */
		markLively: useCallback(() => {
			livelyAt.current = Date.now();
		}, []),
	};
}
