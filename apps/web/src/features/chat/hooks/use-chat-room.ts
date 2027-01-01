import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useToast } from '@/components/ui/Toast';
import { useWg } from '@/components/wg/WgContextProvider';
import { apiFetch } from '@/core/infra/api-client';
import { deliveryWarning } from '@/core/notifications/delivery-warning';
import { useVisibilityPausedInterval } from '@/core/utils/use-visibility-paused-interval';
import { type Message, useMessage } from '@/shared/i18n/message';
import { explainChatError } from '../chat-errors';
import {
	type ChatReadMarker,
	findFirstUnreadId,
	mergePagedMessagesById,
	mergePagedReactions,
	mergeQuotedMessages,
} from '../chat-pure';
import { summarizeReactions } from '../chat-reactions';
import { CHAT_PAGE_SIZE, createChatRefresher } from '../chat-refresh';
import {
	type ChatMessageInput,
	type PendingChatSend,
	type PersistPendingChatSend,
	postChatMessage,
} from '../chat-send';
import type { ChatMessageDto, ChatReactionRow } from '../chat-types';
import { useChatReactions } from './use-chat-reactions';
import { useChatReadReceipt } from './use-chat-read-receipt';

export type { ChatMessageDto, ChatReactionRow } from '../chat-types';

const CHAT_POLL_INTERVAL_MS = 8000;
/** Poll period once nobody wrote, sent or typed for `CHAT_QUIET_AFTER_MS`. */
const CHAT_QUIET_POLL_INTERVAL_MS = 30_000;
const CHAT_QUIET_AFTER_MS = 2 * 60_000;
const CHAT_INPUT_EVENTS = ['keydown', 'pointerdown', 'touchstart'] as const;

/**
 * Messages, reactions and read state of a WG chat: bootstrap, polling refresh, cursor
 * pagination and all mutations. Paged history does not fit a synced collection, so the refresh
 * loop lives in `createChatRefresher`, which guards every response against newer local changes.
 */
export function useChatRoom({
	wgId,
	shareCode,
	initialMessages,
	initialReactions,
}: {
	wgId: string;
	shareCode: string;
	initialMessages: ChatMessageDto[];
	initialReactions: ChatReactionRow[];
}) {
	const { identity } = useWg();
	const toast = useToast();
	const render = useMessage();
	const encodedShareCode = encodeURIComponent(shareCode);
	const messagesUrl = `/api/wg/${encodedShareCode}/chat/messages`;

	const [messages, setMessages] = useState<ChatMessageDto[]>(initialMessages);
	const [quoted, setQuoted] = useState<ChatMessageDto[]>([]);
	const [reactionRows, setReactionRows] = useState<ChatReactionRow[]>(initialReactions);
	const [reads, setReads] = useState<ChatReadMarker[]>([]);
	const [hasMoreOlder, setHasMoreOlder] = useState(initialMessages.length >= CHAT_PAGE_SIZE);
	const [bootstrapping, setBootstrapping] = useState(initialMessages.length === 0);
	const [bootstrapError, setBootstrapError] = useState(false);
	const [loadingOlder, setLoadingOlder] = useState(false);
	const [olderError, setOlderError] = useState(false);
	const [refreshError, setRefreshError] = useState(false);
	// Where the "Neue Nachrichten" divider goes; set once at the first load and kept until the chat closes.
	const [firstUnreadId, setFirstUnreadId] = useState<string | null>(null);
	const loadingOlderRef = useRef(false);
	const messagesRef = useRef(messages);
	messagesRef.current = messages;

	const receipt = useChatReadReceipt({ shareCode, memberId: identity.memberId, messages });
	const reactions = useChatReactions({
		encodedShareCode,
		memberId: identity.memberId,
		setReactionRows,
	});
	const reactionTracker = reactions.tracker;

	const reactionsByMessage = useMemo(
		() => summarizeReactions(reactionRows, identity.memberId),
		[reactionRows, identity.memberId],
	);

	const refresher = useMemo(
		() =>
			createChatRefresher({
				messagesUrl,
				memberId: identity.memberId,
				fetchJson: (url, init) => apiFetch(url, init),
				getMessages: () => messagesRef.current,
				reactions: reactionTracker,
				setRefreshError,
				setMessages,
				setQuoted,
				setReactionRows,
				setHasMoreOlder,
				setReads,
				onReadMarker: (marker, latest) =>
					setFirstUnreadId(findFirstUnreadId(latest, marker, identity.memberId)),
			}),
		[identity.memberId, messagesUrl, reactionTracker],
	);
	// A successful poll also clears the first-load error screen; otherwise it would stay up
	// (hiding the loaded messages) until the user taps "Erneut versuchen".
	const refresh = useCallback(async () => {
		const ok = await refresher.refresh();
		if (ok) setBootstrapError(false);
		return ok;
	}, [refresher]);

	// 8 s while the chat is lively, 30 s after two quiet minutes; a new message, a send or any
	// input makes it lively again.
	const [quiet, setQuiet] = useState(false);
	const livelyAtRef = useRef(Date.now());
	const markLively = useCallback(() => {
		livelyAtRef.current = Date.now();
		setQuiet(false);
	}, []);
	const poll = useCallback(async () => {
		const latestBefore = messagesRef.current.at(-1)?.id;
		await refresh();
		if (messagesRef.current.at(-1)?.id !== latestBefore) markLively();
		else if (Date.now() - livelyAtRef.current >= CHAT_QUIET_AFTER_MS) setQuiet(true);
	}, [markLively, refresh]);
	useEffect(() => {
		for (const type of CHAT_INPUT_EVENTS)
			window.addEventListener(type, markLively, { passive: true });
		return () => {
			for (const type of CHAT_INPUT_EVENTS) window.removeEventListener(type, markLively);
		};
	}, [markLively]);
	useVisibilityPausedInterval(
		() => void poll(),
		wgId ? (quiet ? CHAT_QUIET_POLL_INTERVAL_MS : CHAT_POLL_INTERVAL_MS) : null,
	);

	// Bootstrap through the gated API when the RSC passed no messages (the server render
	// intentionally loads none, see chat/page.tsx).
	const bootstrappedRef = useRef(initialMessages.length > 0);
	const loadInitialMessages = useCallback(async () => {
		setBootstrapError(false);
		setBootstrapping(true);
		const loaded = await refresher.refresh();
		setBootstrapError(!loaded);
		setBootstrapping(false);
	}, [refresher]);
	useEffect(() => {
		if (bootstrappedRef.current) return;
		bootstrappedRef.current = true;
		void loadInitialMessages();
	}, [loadInitialMessages]);

	async function loadOlder(): Promise<void> {
		if (loadingOlderRef.current || !hasMoreOlder) return;
		const oldest = messages[0];
		if (!oldest) return;
		loadingOlderRef.current = true;
		setOlderError(false);
		setLoadingOlder(true);
		try {
			const res = await apiFetch<{
				messages: ChatMessageDto[];
				quoted?: ChatMessageDto[];
				reactions: ChatReactionRow[];
			}>(
				`${messagesUrl}?limit=${CHAT_PAGE_SIZE}&before=${encodeURIComponent(oldest.createdAt)}&beforeId=${encodeURIComponent(oldest.id)}`,
				{ memberId: identity.memberId },
			);
			if (!res.ok) {
				setOlderError(true);
				return;
			}
			if (res.data.messages.length === 0) {
				setHasMoreOlder(false);
				return;
			}
			setMessages((prev) => mergePagedMessagesById(res.data.messages, prev));
			setQuoted((prev) => mergeQuotedMessages(prev, res.data.quoted ?? []));
			setReactionRows((prev) => mergePagedReactions(res.data.reactions, prev));
			setHasMoreOlder(res.data.messages.length >= CHAT_PAGE_SIZE);
		} finally {
			loadingOlderRef.current = false;
			setLoadingOlder(false);
		}
	}

	async function sendMessage(
		input: ChatMessageInput,
		pending: PendingChatSend,
		persistPending: PersistPendingChatSend,
	): Promise<{ message: ChatMessageDto } | { error: Message }> {
		const result = await postChatMessage(input, {
			messagesUrl,
			memberId: identity.memberId,
			pending,
			persistPending,
		});
		if (!result.ok) {
			return {
				error:
					result.reason === 'key_unavailable'
						? { key: 'chat.errors.keyUnavailable' }
						: result.reason === 'replay_expired'
							? { key: 'chat.errors.replayExpired' }
							: explainChatError('send', result.error),
			};
		}
		const warning = deliveryWarning(result.warning, {
			failed: 'chat.warning.deliveryFailed',
			unknown: 'chat.warning.deliveryUnknown',
		});
		if (warning) toast.info(render(warning));
		return { message: result.message };
	}

	/** Puts a delivered message into the history; the chat that sent it may be closed by now. */
	function showSent(sent: ChatMessageDto): void {
		markLively();
		refresher.invalidate();
		setMessages((prev) =>
			prev.some((message) => message.id === sent.id)
				? prev.map((message) => (message.id === sent.id ? sent : message))
				: [...prev, sent],
		);
		void refresh();
	}

	async function editMessage(messageId: string, next: string): Promise<Message | null> {
		const res = await apiFetch<{ message: ChatMessageDto }>(`${messagesUrl}/${messageId}`, {
			method: 'PATCH',
			memberId: identity.memberId,
			body: JSON.stringify({ body: next }),
		});
		if (!res.ok) {
			return explainChatError('edit', res.error);
		}
		refresher.invalidate();
		const editedAt =
			typeof res.data.message.editedAt === 'string'
				? res.data.message.editedAt
				: new Date().toISOString();
		setMessages((prev) =>
			prev.map((m) => (m.id === messageId ? { ...m, body: res.data.message.body, editedAt } : m)),
		);
		return null;
	}

	async function deleteMessage(messageId: string): Promise<Message | null> {
		const res = await apiFetch(`${messagesUrl}/${messageId}`, {
			method: 'DELETE',
			memberId: identity.memberId,
		});
		if (!res.ok) {
			return explainChatError('delete', res.error);
		}
		refresher.invalidate();
		setMessages((prev) =>
			prev.map((m) =>
				m.id === messageId
					? { ...m, body: null, imageUrl: null, deletedAt: new Date().toISOString() }
					: m,
			),
		);
		return null;
	}

	return {
		messages,
		quoted,
		reads,
		reactionsByMessage,
		firstUnreadId,
		hasMoreOlder,
		bootstrapping,
		bootstrapError,
		loadingOlder,
		olderError,
		refreshError,
		scrollRef: receipt.scrollRef,
		readSentinelRef: receipt.readSentinelRef,
		refresh,
		loadInitialMessages,
		loadOlder,
		sendMessage,
		showSent,
		react: reactions.react,
		unreact: reactions.unreact,
		editMessage,
		deleteMessage,
	};
}
