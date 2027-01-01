'use client';

import { useMessageScroller } from '@shadcn/react/message-scroller';
import { useLocale, useTranslations } from 'next-intl';
import { type RefObject, useEffect, useMemo, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { MessageScrollerItem } from '@/components/ui/message-scroller';
import { Spinner } from '@/components/ui/spinner';
import { SYSTEM_MESSAGE_KIND } from '@/core/feed-kinds';
import { calendarDaysBetween } from '@/core/utils/time';
import type { Locale } from '@/shared/i18n/locale';
import { type Message, useMessage } from '@/shared/i18n/message';
import { cn } from '@/shared/lib/cn';
import type { MemberRef } from '@/shared/lib/member-types';
import { chatEditDraftKey } from '../chat-draft';
import {
	type ChatReadMarker,
	chatDayLabel,
	countChatReaders,
	groupMessagesByDay,
} from '../chat-pure';
import { parseStoryReply } from '../chat-story';
import { foldJoins } from '../chat-system';
import type { BubbleMessage, ReactionSummary } from '../chat-types';
import { useBottomEdgeAnchor } from '../hooks/use-bottom-edge-anchor';
import { MessageBubble } from './MessageBubble';
import { SystemMessage } from './SystemMessage';

interface MessageListProps {
	/** Everything the server has, and after it what is still on its way there. */
	messages: BubbleMessage[];
	/** What some of them answer, from pages that are not loaded. */
	quoted: readonly BubbleMessage[];
	/** A message keeps its list key when the server gives it an id of its own. */
	listKey: (messageId: string) => string;
	members: readonly MemberRef[];
	currentMemberId: string;
	shareCode: string;
	/** The unread divider goes before this message. */
	firstUnreadId?: string | null;
	isAdmin: boolean;
	reactionsByMessage: Map<string, ReactionSummary[]>;
	reads: readonly ChatReadMarker[];
	/** Members whose read markers count: everyone active except the viewer. */
	readerIds: readonly string[];
	hasMoreOlder: boolean;
	loadingOlder: boolean;
	olderError: boolean;
	scrollRef: RefObject<HTMLDivElement | null>;
	onLoadOlder: () => void;
	onReact: (messageId: string, emoji: string) => Promise<Message | null>;
	onUnreact: (messageId: string, emoji: string) => Promise<Message | null>;
	onEdit: (messageId: string, next: string) => Promise<Message | null>;
	onDelete: (messageId: string) => Promise<Message | null>;
	onReply: (messageId: string) => void;
	onRetry: (messageId: string) => void;
	onTakeBack: (messageId: string) => void;
}
const NO_REACTIONS: ReactionSummary[] = [];
const HIGHLIGHT_MS = 2500;
const HIGHLIGHT = 'color-mix(in oklab, var(--brand) 45%, transparent)';
// Lets a freshly loaded page lay out before one of its messages is scrolled to.
const JUMP_DELAY_MS = 120;
/** Room between the edge of the history and a message jumped to. */
const JUMP_MARGIN_PX = 72;
const RUN_WINDOW_MS = 5 * 60 * 1000;
/** So many events in a row are posters; a whole evening of expenses would push the talk away. */
const POSTERS_IN_A_ROW = 2;
/** Up to yesterday. What is older is one line, so that catching up on two weeks stays short. */
const POSTER_DAYS = 1;
const POSTER_KINDS: ReadonlySet<string> = new Set(['expense.created', 'chore.completed']);
/** On the paper: the day, and where the new messages begin. */
const PAPER_PILL =
	'w-fit min-w-0 rounded-full bg-background/75 px-3 py-1 text-center text-meta text-foreground/80 [overflow-wrap:anywhere] dark:bg-background/60';

/** Same person within a few minutes: the bubbles belong together, unless a quote stands between them. */
function continuesRun(
	previous: BubbleMessage | undefined,
	current: BubbleMessage | undefined,
	firstUnreadId: string | null,
	names: readonly string[],
): boolean {
	if (!previous || !current || current.id === firstUnreadId) return false;
	const previousTime = Date.parse(previous.createdAt);
	const currentTime = Date.parse(current.createdAt);
	return (
		previous.kind !== SYSTEM_MESSAGE_KIND &&
		current.kind !== SYSTEM_MESSAGE_KIND &&
		previous.senderMemberId !== null &&
		previous.senderMemberId === current.senderMemberId &&
		currentTime >= previousTime &&
		currentTime - previousTime <= RUN_WINDOW_MS &&
		!parseStoryReply(current.body, names)
	);
}

export function MessageList({
	messages,
	quoted,
	listKey,
	members,
	currentMemberId,
	shareCode,
	firstUnreadId = null,
	isAdmin,
	reactionsByMessage,
	reads,
	readerIds,
	hasMoreOlder,
	loadingOlder,
	olderError,
	scrollRef,
	onLoadOlder,
	onReact,
	onUnreact,
	onEdit,
	onDelete,
	onReply,
	onRetry,
	onTakeBack,
}: MessageListProps) {
	const t = useTranslations('chat.list');
	const render = useMessage();
	const locale = useLocale() as Locale;
	const topSentinelRef = useRef<HTMLDivElement | null>(null);
	useBottomEdgeAnchor(scrollRef);
	useEffect(() => {
		const sentinel = topSentinelRef.current;
		const root = scrollRef.current;
		if (
			!sentinel ||
			!root ||
			!hasMoreOlder ||
			loadingOlder ||
			olderError ||
			typeof IntersectionObserver === 'undefined'
		)
			return;
		const observer = new IntersectionObserver(
			(entries) => {
				if (entries.some((entry) => entry.isIntersecting)) onLoadOlder();
			},
			{ root, threshold: 0.1 },
		);
		observer.observe(sentinel);
		return () => observer.disconnect();
	}, [hasMoreOlder, loadingOlder, olderError, onLoadOlder, scrollRef]);

	const messagesById = useMemo(
		() => new Map(messages.map((message) => [message.id, message])),
		[messages],
	);

	// The message to bring into view: from a mention push (`/chat#message-<id>`) or a tapped quote.
	const [jumpTarget, setJumpTarget] = useState<string | null>(null);
	const { scrollToMessage } = useMessageScroller();
	useEffect(() => {
		const readHash = () =>
			setJumpTarget(/^#message-([\w-]+)$/.exec(window.location.hash)?.[1] ?? null);
		readHash();
		// A mention opened while the chat is already showing changes only the fragment.
		window.addEventListener('hashchange', readHash);
		return () => window.removeEventListener('hashchange', readHash);
	}, []);
	useEffect(() => {
		if (!jumpTarget) return;
		const timer = window.setTimeout(() => {
			if (!messagesById.has(jumpTarget) && hasMoreOlder) {
				// Not in the loaded pages: page backwards until it appears or the history is exhausted.
				if (!loadingOlder && !olderError) onLoadOlder();
				return;
			}
			setJumpTarget(null);
			// Not scrollIntoView: the scroller would follow new messages on and pull the view back down.
			scrollToMessage(jumpTarget, { align: 'nearest', scrollMargin: JUMP_MARGIN_PX });
			document
				.getElementById(`message-${jumpTarget}`)
				?.animate([{ backgroundColor: HIGHLIGHT }, { backgroundColor: 'transparent' }], {
					duration: HIGHLIGHT_MS,
					easing: 'ease-in',
				});
		}, JUMP_DELAY_MS);
		return () => window.clearTimeout(timer);
	}, [
		jumpTarget,
		messagesById,
		hasMoreOlder,
		loadingOlder,
		olderError,
		onLoadOlder,
		scrollToMessage,
	]);

	// The history starts at its end. With more news than fit there, it starts where they begin.
	const openedRef = useRef(false);
	useEffect(() => {
		if (openedRef.current || !firstUnreadId) return;
		const frame = requestAnimationFrame(() => {
			openedRef.current = true;
			const view = scrollRef.current;
			const line = view?.querySelector('[data-slot="chat-unread"]');
			if (!view || !line || window.location.hash) return;
			if (line.getBoundingClientRect().top < view.getBoundingClientRect().top)
				scrollToMessage(firstUnreadId, { align: 'start', scrollMargin: 0 });
		});
		return () => cancelAnimationFrame(frame);
	}, [firstUnreadId, scrollRef, scrollToMessage]);

	const memberLookup = useMemo(
		() => new Map(members.map((member) => [member.id, member])),
		[members],
	);
	// A withdrawn system notice (e.g. its expense was deleted) leaves no trace,
	// unlike a deleted member message, which keeps its deleted bubble.
	const visibleMessages = useMemo(
		() =>
			messages.filter((message) => !(message.kind === SYSTEM_MESSAGE_KIND && message.deletedAt)),
		[messages],
	);
	const names = useMemo(() => members.map((member) => member.name), [members]);
	const groups = useMemo(
		() =>
			groupMessagesByDay(visibleMessages).map((group) => ({
				...group,
				messages: foldJoins(group.messages, firstUnreadId),
			})),
		[visibleMessages, firstUnreadId],
	);
	const oldestId = visibleMessages[0]?.id;
	const lastOwnId = visibleMessages.findLast(
		(message) =>
			message.senderMemberId === currentMemberId && !message.deletedAt && !message.outgoing,
	)?.id;
	// Counted once for the divider: what arrives while the chat is open is not part of it. Null when
	// unread messages may lie before the loaded page.
	// biome-ignore lint/correctness/useExhaustiveDependencies: see above
	const unreadCount = useMemo(() => {
		const start = visibleMessages.findIndex((message) => message.id === firstUnreadId);
		if (start < 0 || (start === 0 && hasMoreOlder)) return null;
		return visibleMessages
			.slice(start)
			.filter(
				(message) =>
					!message.deletedAt &&
					(message.senderMemberId ?? message.systemPayload?.actorMemberId) !== currentMemberId,
			).length;
	}, [firstUnreadId]);
	const now = new Date();

	// Each message is a direct, stable child of MessageScrollerContent. Inserting
	// older messages moves the previous first item, which enables prepend restore.
	// scrollAnchor stays false: this is a live group chat, not an anchored AI turn.
	return groups.flatMap((group) => {
		const recent = calendarDaysBetween(group.day, now) <= POSTER_DAYS;
		return group.messages.map((message, index) => {
			const startsRun = !continuesRun(group.messages[index - 1], message, firstUnreadId, names);
			const endsRun = !continuesRun(message, group.messages[index + 1], firstUnreadId, names);
			const isSystem = message.kind === SYSTEM_MESSAGE_KIND;
			const isPoster =
				isSystem &&
				recent &&
				group.messages
					.slice(Math.max(0, index - POSTERS_IN_A_ROW), index)
					.filter((earlier) => POSTER_KINDS.has(earlier.systemKind ?? '')).length <
					POSTERS_IN_A_ROW;
			const isOwn = message.senderMemberId === currentMemberId;
			const replyTo = message.replyToMessageId
				? (messagesById.get(message.replyToMessageId) ??
					quoted.find(({ id }) => id === message.replyToMessageId) ??
					null)
				: null;
			return (
				<MessageScrollerItem
					key={listKey(message.id)}
					messageId={message.id}
					className={cn(
						// Safari has no scroll anchoring: items that get their real height only when they come
						// near the view would make the history jump while scrolling up.
						'min-w-full [content-visibility:visible]',
						index === 0 ? 'pt-3' : isSystem ? 'pt-2.5' : startsRun ? 'pt-3.5' : 'pt-[3px]',
					)}
				>
					{message.id === oldestId && hasMoreOlder && (
						<div className="flex flex-col items-center gap-2 px-4 pb-4">
							<div ref={topSentinelRef} className="h-1" aria-hidden />
							{olderError && (
								<p role="alert" className={cn(PAPER_PILL, 'text-destructive-text')}>
									{t('olderError')}
								</p>
							)}
							<Button
								variant="outline"
								className="min-h-11 rounded-full px-4"
								disabled={loadingOlder}
								onClick={onLoadOlder}
							>
								{loadingOlder && <Spinner data-icon="inline-start" aria-hidden />}
								{loadingOlder ? t('olderLoading') : olderError ? t('retry') : t('loadOlder')}
							</Button>
						</div>
					)}
					{index === 0 && (
						<div className="flex justify-center px-4 pb-3">
							<p data-slot="chat-day" className={PAPER_PILL}>
								{render(chatDayLabel(group.day, now, locale))}
							</p>
						</div>
					)}
					{message.id === firstUnreadId && (
						<div
							data-slot="chat-unread"
							className="flex items-center px-4 pt-1 pb-3.5 before:h-px before:min-w-4 before:flex-1 before:bg-foreground/20 after:h-px after:min-w-4 after:flex-1 after:bg-foreground/20"
						>
							<p className={cn(PAPER_PILL, 'font-semibold text-foreground')}>
								{unreadCount === null ? t('unread') : t('unreadCount', { count: unreadCount })}
							</p>
						</div>
					)}
					{isSystem ? (
						<SystemMessage
							shareCode={shareCode}
							systemKind={message.systemKind ?? null}
							payload={message.systemPayload ?? null}
							createdAt={message.createdAt}
							currentMemberId={currentMemberId}
							compact={!isPoster}
						/>
					) : (
						<MessageBubble
							key={currentMemberId}
							message={message}
							sender={memberLookup.get(message.senderMemberId ?? '') ?? null}
							currentMemberId={currentMemberId}
							startsRun={startsRun}
							endsRun={endsRun}
							isAdmin={isAdmin}
							isOwn={isOwn}
							readByIds={
								isOwn
									? readerIds
											.filter((id) => countChatReaders(message.createdAt, reads, [id]) > 0)
											.join(' ')
									: ''
							}
							readTotal={readerIds.length}
							showsReadBy={message.id === lastOwnId}
							draftKey={chatEditDraftKey(shareCode, currentMemberId, message.id)}
							reactions={reactionsByMessage.get(message.id) ?? NO_REACTIONS}
							replyTo={replyTo}
							replyToSender={memberLookup.get(replyTo?.senderMemberId ?? '') ?? null}
							onReact={onReact}
							onUnreact={onUnreact}
							onEdit={onEdit}
							onDelete={onDelete}
							onReply={onReply}
							onJump={setJumpTarget}
							onRetry={onRetry}
							onTakeBack={onTakeBack}
						/>
					)}
				</MessageScrollerItem>
			);
		});
	});
}
