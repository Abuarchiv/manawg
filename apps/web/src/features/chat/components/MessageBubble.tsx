'use client';

import dynamic from 'next/dynamic';
import { useTranslations } from 'next-intl';
import { memo, useEffect, useId, useMemo, useRef, useState } from 'react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { ReplyIcon } from '@/components/ui/icons';
import { useToast } from '@/components/ui/Toast';
import { MemberAvatar } from '@/components/wg/MemberAvatar';
import { useWg } from '@/components/wg/WgContextProvider';
import { type Message, useMessage } from '@/shared/i18n/message';
import { cn } from '@/shared/lib/cn';
import { usePreload } from '@/shared/lib/use-preload';
import { whenOnline } from '@/shared/lib/when-online';
import { CHAT_BODY_MAX } from '../chat-pure';
import { parseStoryReply } from '../chat-story';
import type { BubbleMessage, ReactionSummary } from '../chat-types';
import { useBubbleGestures } from '../hooks/use-bubble-gestures';
import { useBubbleTap } from '../hooks/use-bubble-tap';
import { useMessageBubbleActions } from '../hooks/use-message-bubble-actions';
import { BubbleBody } from './BubbleBody';
import styles from './chat.module.css';
import { MessageEditForm, MessageReactions } from './MessageBubbleParts';
import type { BubbleOverlay } from './MessageOverlays';
import { StoryQuote } from './StoryQuote';
import { UnsentNote } from './UnsentNote';

const loadOverlays = () => import('./MessageOverlays').then((module) => module.MessageOverlays);
// Without `ssr: false` it has no Suspense boundary of its own, and the first menu blanks the whole chat.
const MessageOverlays = dynamic(whenOnline(loadOverlays), { ssr: false });

/** A message younger than this when it first renders was just sent or received and slides in. */
const FRESH_MS = 10_000;
/** What a double tap says. */
const HEART = '❤️';
/** Where a bubble stands, and the story it answers above it. */
const COLUMN = 'col-start-2 flex w-fit max-w-[min(94%,18.125rem)] min-w-0 flex-col';

interface MessageBubbleProps {
	message: BubbleMessage;
	sender: { name: string } | null;
	currentMemberId: string;
	isAdmin: boolean;
	isOwn: boolean;
	/** First and last message of a run by the same person: name on top, avatar and corner below. */
	startsRun: boolean;
	endsRun: boolean;
	/** Own messages: ids of who has read this one, joined to one string so that `memo` can compare it. */
	readByIds: string;
	readTotal: number;
	/** The newest own message shows who has read it. */
	showsReadBy: boolean;
	draftKey: string;
	reactions: ReactionSummary[];
	replyTo: BubbleMessage | null;
	replyToSender: { name: string } | null;
	onReact: (messageId: string, emoji: string) => Promise<Message | null>;
	onUnreact: (messageId: string, emoji: string) => Promise<Message | null>;
	onEdit: (messageId: string, next: string) => Promise<Message | null>;
	onDelete: (messageId: string) => Promise<Message | null>;
	onReply: (messageId: string) => void;
	onJump: (messageId: string) => void;
	/** For a message the server does not have: send it again, or take it back into the composer. */
	onRetry: (messageId: string) => void;
	onTakeBack: (messageId: string) => void;
}

export const MessageBubble = memo(function MessageBubble({
	message,
	sender,
	currentMemberId,
	isAdmin,
	isOwn,
	startsRun,
	endsRun,
	readByIds,
	readTotal,
	showsReadBy,
	draftKey,
	reactions,
	replyTo,
	replyToSender,
	onReact,
	onUnreact,
	onEdit,
	onDelete,
	onReply,
	onJump,
	onRetry,
	onTakeBack,
}: MessageBubbleProps) {
	usePreload(loadOverlays);
	const t = useTranslations('chat');
	const tCommon = useTranslations('common');
	const render = useMessage();
	const toast = useToast();
	const { members } = useWg();
	const memberNames = useMemo(() => members.map((m) => m.name), [members]);
	const quotedId = message.replyToMessageId;
	const body = message.body ?? '';
	const story = quotedId ? null : parseStoryReply(body, memberNames);
	const text = story?.reply ?? body;
	const storyLength = body.length - text.length;
	const actions = useMessageBubbleActions({
		message,
		text,
		draftKey,
		onReact,
		onUnreact,
		onEdit: (id, next) => onEdit(id, body.slice(0, storyLength) + next),
		onDelete,
	});
	const { editing, pending, reactionPending, error } = actions;
	const editTextareaRef = useRef<HTMLTextAreaElement | null>(null);
	const triggerRef = useRef<HTMLButtonElement | null>(null);
	const deletedRef = useRef<HTMLParagraphElement | null>(null);
	const rowRef = useRef<HTMLDivElement | null>(null);
	const liftRef = useRef<HTMLDivElement | null>(null);
	const replyIconRef = useRef<HTMLSpanElement | null>(null);
	const wasEditingRef = useRef(false);
	const bodyId = useId();
	const [overlay, setOverlay] = useState<BubbleOverlay>(null);
	// Mounted with the first opening: a long history would otherwise carry two overlays per message.
	const [overlaysMounted, setOverlaysMounted] = useState(false);
	const [lifted, setLifted] = useState(false);
	const [heart, setHeart] = useState(false);
	const [fresh] = useState(() => Date.now() - Date.parse(message.createdAt) < FRESH_MS);
	const isDeleted = Boolean(message.deletedAt);
	const isOutgoing = message.outgoing !== undefined;
	const readBy = members.filter((m) => readByIds.includes(m.id)).map((m) => m.name);
	const readByAll = readTotal > 0 && readBy.length >= readTotal;

	function openMenu() {
		if (pending) return;
		setOverlaysMounted(true);
		setOverlay('menu');
	}
	async function react(emoji: string, mine: boolean) {
		const failure = await actions.toggleReaction(emoji, mine);
		if (failure) toast.error(render(failure));
	}

	const gestures = useBubbleGestures({
		rowRef,
		iconRef: replyIconRef,
		enabled: !isDeleted && !editing && !pending && !isOutgoing,
		onReply: () => onReply(message.id),
		onLongPress: openMenu,
	});
	const tap = useBubbleTap({
		swallowsClick: gestures.swallowsClick,
		onMenu: openMenu,
		onLike: () => {
			const mine = reactions.some((reaction) => reaction.emoji === HEART && reaction.mine);
			setHeart(!mine);
			void react(HEART, mine);
		},
	});

	const showsReactions =
		!isDeleted && !isOutgoing && (reactions.length > 0 || reactionPending !== null);
	const senderName = sender?.name ?? tCommon('unknownPerson');
	const ownName = members.find((m) => m.id === currentMemberId)?.name ?? '';
	const bubble = {
		message,
		senderName,
		isOwn,
		startsRun,
		endsRun,
		memberNames,
		ownName,
		quote: quotedId
			? { message: replyTo, senderName: replyToSender?.name ?? tCommon('unknownPerson') }
			: null,
		story,
		hasReactions: showsReactions,
		readByAll,
	};

	// biome-ignore lint/correctness/useExhaustiveDependencies: a failed save adds its reason below the field
	useEffect(() => {
		if (!editing) {
			if (wasEditingRef.current) {
				wasEditingRef.current = false;
				triggerRef.current?.focus();
			}
			return;
		}
		wasEditingRef.current = true;
		editTextareaRef.current?.focus({ preventScroll: true });
		// WebKit does not scroll the grown bubble into view on its own; do it after layout. With large
		// text not all of it fits: save and cancel, or the reason of a failed save, come first then.
		const frame = requestAnimationFrame(() => {
			for (const part of [rowRef.current, rowRef.current?.lastElementChild])
				part?.scrollIntoView({ block: 'nearest' });
		});
		return () => cancelAnimationFrame(frame);
	}, [editing, error]);

	return (
		// Swipe right to reply: the row slides, the reply arrow fades in behind it.
		<div className="relative touch-pan-y overflow-x-clip" {...gestures.handlers}>
			<span
				ref={replyIconRef}
				aria-hidden
				className="absolute start-3 top-1/2 flex size-9 -translate-y-1/2 items-center justify-center rounded-full bg-background text-foreground opacity-0 shadow-float"
			>
				<ReplyIcon className="size-5" />
			</span>
			<div
				ref={rowRef}
				id={`message-${message.id}`}
				aria-busy={pending || Boolean(reactionPending) || message.outgoing?.status === 'sending'}
				className={cn(
					'grid grid-cols-[32px_minmax(0,1fr)] gap-x-[9px] px-[15px] transition-transform duration-200 ease-out',
					story && 'pt-[11px]',
					// Clear of the fade at the lower edge of the history.
					editing && '*:scroll-mb-[48px]',
					fresh && [
						'motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-2',
						'motion-safe:[animation-duration:170ms]',
					],
				)}
			>
				{!isOwn && endsRun && !editing && (
					<MemberAvatar
						name={senderName}
						size={32}
						// Level with the bubble, not with the reactions hanging from it.
						className={cn('col-start-1 row-start-1 self-end', showsReactions && 'mb-[15px]')}
					/>
				)}
				{editing ? (
					<>
						{story && (
							<div className={cn(COLUMN, 'items-end justify-self-end [--tone:var(--own)]')}>
								<StoryQuote story={story} toViewer={story.name === ownName} isOwn />
							</div>
						)}
						<MessageEditForm
							messageId={message.id}
							draft={actions.draft}
							maxLength={CHAT_BODY_MAX - storyLength}
							error={error}
							pending={pending}
							textareaRef={editTextareaRef}
							onChange={actions.changeDraft}
							onSave={() => void actions.saveEdit()}
							onCancel={actions.cancelEdit}
							canCancel={() => !actions.pendingRef.current}
						/>
						{error && (
							<Alert
								id={`message-edit-error-${message.id}`}
								variant="destructive"
								className="col-span-full mt-1.5 bg-[color-mix(in_oklab,var(--destructive)_10%,var(--background))]"
							>
								<AlertDescription>{render(error)}</AlertDescription>
							</Alert>
						)}
					</>
				) : isDeleted ? (
					<p
						ref={deletedRef}
						tabIndex={-1}
						className={cn(
							'col-start-2 row-start-1 w-fit rounded-[1.25rem] border border-border bg-background/80 px-3.5 py-2 text-sm text-muted-foreground outline-none',
							isOwn && 'justify-self-end',
						)}
					>
						{t('deleted')}
					</p>
				) : (
					<div
						ref={liftRef}
						className={cn(
							COLUMN,
							'row-start-1',
							isOwn ? 'items-end justify-self-end' : 'items-start',
							lifted && 'opacity-0',
						)}
					>
						<div
							data-slot="bubble-content"
							// The one layer for bubble and button: links and quotes inside must reach above the button.
							// No text selection or iOS callout: a long press opens the menu instead.
							className="relative isolate max-w-full min-w-0 select-none [-webkit-touch-callout:none] motion-safe:transition-transform motion-safe:duration-150 motion-safe:has-[>button:active]:scale-[0.98]"
						>
							<BubbleBody
								{...bubble}
								bodyId={bodyId}
								swallowsClick={gestures.swallowsClick}
								onJump={() => {
									if (quotedId && !gestures.swallowsClick()) onJump(quotedId);
								}}
							>
								{heart && (
									<span
										aria-hidden
										onAnimationEnd={() => setHeart(false)}
										className={cn(
											styles.heart,
											'pointer-events-none absolute inset-0 z-2 flex items-center justify-center text-[3.5rem] leading-none',
										)}
									>
										{HEART}
									</span>
								)}
							</BubbleBody>
							{/* Covers the bubble; links, the quote and the picture lie above it and keep their own tap. */}
							{!isOutgoing && (
								<button
									ref={triggerRef}
									type="button"
									// Safari's Tab key skips buttons without a tabindex.
									tabIndex={0}
									aria-haspopup="dialog"
									aria-expanded={overlay === 'menu'}
									aria-label={t('menu.actionsFor', { name: senderName })}
									aria-describedby={story ? `${bodyId}-story ${bodyId}` : body ? bodyId : undefined}
									disabled={pending}
									{...tap}
									className={cn(
										'absolute cursor-pointer rounded-[1.25rem] outline-none focus-visible:ring-3 focus-visible:ring-ring',
										// The focus ring keeps clear of the words of a quote, which have no ground.
										story ? '-inset-1.5' : 'inset-0',
									)}
								/>
							)}
						</div>
						{showsReactions && (
							<MessageReactions
								reactions={reactions}
								senderName={senderName}
								pendingEmoji={reactionPending}
								onToggle={(emoji, mine) => void react(emoji, mine)}
								isOwn={isOwn}
							/>
						)}
					</div>
				)}
				{message.outgoing?.status === 'failed' && (
					<UnsentNote
						error={message.outgoing.error}
						onRetry={() => onRetry(message.id)}
						onTakeBack={() => onTakeBack(message.id)}
					/>
				)}
				{showsReadBy && readBy.length > 0 && !editing && (
					<span
						role="img"
						aria-label={
							readByAll ? t('bubble.readAll') : t('bubble.readSome', { names: readBy.join(', ') })
						}
						className="col-start-2 flex justify-self-end pt-1.5 pe-0.5"
					>
						{readBy.map((name) => (
							<MemberAvatar
								key={name}
								name={name}
								size={20}
								className="ring-2 ring-background not-first:-ms-1"
							/>
						))}
					</span>
				)}
			</div>
			{overlaysMounted && (
				<MessageOverlays
					bubble={bubble}
					reactions={reactions}
					readBy={readBy}
					currentMemberId={currentMemberId}
					isAdmin={isAdmin}
					actions={actions}
					overlay={overlay}
					setOverlay={setOverlay}
					onLift={setLifted}
					swallowsClick={gestures.swallowsClick}
					onReact={(emoji, mine) => void react(emoji, mine)}
					onReply={() => onReply(message.id)}
					liftRef={liftRef}
					triggerRef={triggerRef}
					deletedRef={deletedRef}
				/>
			)}
		</div>
	);
});
