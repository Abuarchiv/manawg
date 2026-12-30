'use client';

import { useTranslations } from 'next-intl';
import { useCallback, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import {
	MessageScroller,
	MessageScrollerContent,
	MessageScrollerProvider,
	MessageScrollerViewport,
} from '@/components/ui/message-scroller';
import { useWg } from '@/components/wg/WgContextProvider';
import { useOnlineStatus } from '@/core/hooks/use-online-status';
import { useStableCallback } from '@/core/hooks/use-stable-callback';
import { chatDraftKey } from '@/core/offline/chat-handoff';
import { cn } from '@/shared/lib/cn';
import type { OutboxItem } from '../chat-outbox';
import { previewBody } from '../chat-pure';
import type { ChatMessageInput, PendingChatSendRequest } from '../chat-send';
import { writtenText } from '../chat-story';
import { useChatOutbox } from '../hooks/use-chat-outbox';
import { type ChatMessageDto, type ChatReactionRow, useChatRoom } from '../hooks/use-chat-room';
import { useChatViewportFit } from '../hooks/use-chat-viewport-fit';
import { ChatBanner } from './ChatBanner';
import { ChatComposer } from './ChatComposer';
import {
	ChatEmptyPlaceholder,
	ChatLoadErrorPlaceholder,
	ChatLoadingPlaceholder,
} from './ChatPlaceholder';
import { JumpToNewest } from './JumpToNewest';
import { MessageList } from './MessageList';

const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';

function subscribeReducedMotion(onChange: () => void) {
	const query = window.matchMedia(REDUCED_MOTION_QUERY);
	query.addEventListener('change', onChange);
	return () => query.removeEventListener('change', onChange);
}

interface ChatViewProps {
	wgId: string;
	shareCode: string;
	initialMessages: ChatMessageDto[];
	initialReactions: ChatReactionRow[];
}

export function ChatView({ wgId, shareCode, initialMessages, initialReactions }: ChatViewProps) {
	const t = useTranslations('chat.view');
	const { members, identity, isAdmin } = useWg();
	const chat = useChatRoom({ wgId, shareCode, initialMessages, initialReactions });
	const { messages } = chat;
	const draftKey = chatDraftKey(shareCode, identity.memberId);
	const outbox = useChatOutbox({
		draftKey,
		memberId: identity.memberId,
		messages,
		deliver: chat.sendMessage,
		onSent: chat.showSent,
	});
	const shown = useMemo(() => [...messages, ...outbox.outgoing], [messages, outbox.outgoing]);
	const online = useOnlineStatus();
	// An explicit scroll behavior overrides the reduced-motion CSS rule, so the button reads the preference itself.
	const reducedMotion = useSyncExternalStore(
		subscribeReducedMotion,
		() => window.matchMedia(REDUCED_MOTION_QUERY).matches,
		() => false,
	);
	const chatRootRef = useRef<HTMLDivElement | null>(null);
	const [replyToId, setReplyToId] = useState<string | null>(null);
	const [replyFocusRequest, setReplyFocusRequest] = useState(0);
	const [returned, setReturned] = useState<OutboxItem | null>(null);
	useChatViewportFit(chatRootRef);

	const readerIds = useMemo(
		() => members.filter((m) => m.active && m.id !== identity.memberId).map((m) => m.id),
		[members, identity.memberId],
	);
	const composerMembers = useMemo(
		() => members.filter((m) => m.active).map((m) => ({ id: m.id, name: m.name })),
		[members],
	);

	const replyTo = replyToId ? (messages.find((m) => m.id === replyToId) ?? null) : null;
	const replyToSender = replyTo?.senderMemberId
		? (members.find((m) => m.id === replyTo.senderMemberId) ?? null)
		: null;

	const stableLoadOlder = useStableCallback(() => void chat.loadOlder());
	const stableReact = useStableCallback(chat.react);
	const stableUnreact = useStableCallback(chat.unreact);
	const stableEdit = useStableCallback(chat.editMessage);
	const stableDelete = useStableCallback(chat.deleteMessage);
	function send(input: ChatMessageInput, pending: PendingChatSendRequest | null) {
		outbox.send(input, pending);
		// Always bring the own message to the end of the list, even when scrolled up.
		requestAnimationFrame(() => {
			const view = chat.scrollRef.current;
			if (view) view.scrollTop = view.scrollHeight;
		});
	}
	const { takeBack } = outbox;
	const onTakeBack = useCallback((id: string) => setReturned(takeBack(id)), [takeBack]);
	const onReply = useCallback((id: string) => {
		setReplyToId(id);
		setReplyFocusRequest((request) => request + 1);
	}, []);

	const isEmpty =
		shown.length === 0 && !chat.bootstrapping && !chat.bootstrapError && !chat.hasMoreOlder;
	const loadFailed = chat.bootstrapError && shown.length === 0;
	const isLoading = chat.bootstrapping && messages.length === 0;
	// Offline, the banner above the chat already says it.
	const isStale = chat.refreshError && !chat.bootstrapping && !loadFailed && online;
	// Outside the scroller, which would open a tall placeholder at its end.
	const placeholder = isLoading ? (
		<ChatLoadingPlaceholder />
	) : loadFailed ? (
		<ChatLoadErrorPlaceholder onRetry={() => void chat.loadInitialMessages()} />
	) : isEmpty ? (
		<ChatEmptyPlaceholder alone={readerIds.length === 0} />
	) : null;

	return (
		<div ref={chatRootRef} className="relative flex min-h-0 flex-1 flex-col">
			{isStale && (
				<div className="absolute inset-x-0 top-[64px] z-1">
					<ChatBanner
						message={t('stale')}
						actionLabel={t('retry')}
						onAction={() => void chat.refresh()}
					/>
				</div>
			)}
			{placeholder ? (
				<div className="min-h-0 flex-1">
					<div
						className={cn(
							'absolute inset-0 flex flex-col overflow-y-auto pt-[64px] pb-(--thumb-action-space,4.5rem)',
							isLoading && 'justify-end overflow-hidden',
						)}
					>
						{placeholder}
					</div>
				</div>
			) : (
				<MessageScrollerProvider
					autoScroll
					defaultScrollPosition="end"
					scrollEdgeThreshold={120}
					scrollPreviousItemPeek={0}
				>
					<MessageScroller className="flex-1">
						<MessageScrollerViewport
							ref={chat.scrollRef}
							preserveScrollOnPrepend
							aria-label={t('logAria')}
							// Messages pass behind the header and the field; what is scrolled to stays clear of both.
							className="scroll-pt-[64px] scroll-pb-(--thumb-action-space,4.5rem) [scroll-behavior:auto]!"
						>
							<MessageScrollerContent
								aria-label={t('logAria')}
								// Bubbles grow from the bottom.
								className="justify-end gap-0 pt-[64px] pb-(--thumb-action-space,4.5rem)"
							>
								<MessageList
									messages={shown}
									quoted={chat.quoted}
									listKey={outbox.bubbleKey}
									members={members}
									currentMemberId={identity.memberId}
									shareCode={shareCode}
									firstUnreadId={chat.firstUnreadId}
									isAdmin={isAdmin}
									reactionsByMessage={chat.reactionsByMessage}
									reads={chat.reads}
									readerIds={readerIds}
									hasMoreOlder={chat.hasMoreOlder}
									loadingOlder={chat.loadingOlder}
									olderError={chat.olderError}
									scrollRef={chat.scrollRef}
									onLoadOlder={stableLoadOlder}
									onReact={stableReact}
									onUnreact={stableUnreact}
									onEdit={stableEdit}
									onDelete={stableDelete}
									onReply={onReply}
									onRetry={outbox.retry}
									onTakeBack={onTakeBack}
								/>
								{/* No MessageScrollerItem, which would count as a message. */}
								<div ref={chat.readSentinelRef} className="h-px shrink-0" aria-hidden />
							</MessageScrollerContent>
						</MessageScrollerViewport>
						<JumpToNewest
							messages={messages}
							currentMemberId={identity.memberId}
							reducedMotion={reducedMotion}
						/>
					</MessageScroller>
				</MessageScrollerProvider>
			)}
			<ChatComposer
				key={`${shareCode}:${identity.memberId}`}
				draftKey={draftKey}
				members={composerMembers}
				currentMemberId={identity.memberId}
				replyToMessageId={replyToId}
				replyFocusRequest={replyFocusRequest}
				replyToPreview={
					replyTo
						? previewBody(
								writtenText(
									replyTo.body,
									members.map((m) => m.name),
								) ?? (replyTo.imageUrl ? t('imagePreview') : ''),
								80,
							)
						: null
				}
				replyToSenderName={replyToSender?.name ?? null}
				replyToOwn={replyTo?.senderMemberId === identity.memberId}
				onClearReply={() => setReplyToId(null)}
				onRestoreReply={setReplyToId}
				returned={returned}
				onSend={send}
				showStarters={isEmpty && readerIds.length > 0}
			/>
		</div>
	);
}
