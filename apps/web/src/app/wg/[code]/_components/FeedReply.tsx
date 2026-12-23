'use client';

import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { type FormEvent, useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { CloseIcon } from '@/components/ui/icons';
import { MemberAvatar } from '@/components/wg/MemberAvatar';
import { useWg } from '@/components/wg/WgContextProvider';
import type { Story } from '@/composition/stories';
import { cn } from '@/shared/lib/cn';
import { postId, type Replies, useReplyField } from '../_hooks/use-replies';
import { storyKey } from './chat-answers';
import { QuickReactions, SendButton } from './ReplyParts';
import { When } from './When';

/** A tap elsewhere has to arrive before the page below the empty field moves up. */
const CLOSE_AFTER_BLUR_MS = 180;
/** More of them are one tap away, in the thread. */
const ANSWERS_VISIBLE = 3;

const quiet =
	'relative z-2 -mx-[8px] flex min-h-[44px] items-center rounded-full px-[8px] text-left text-meta leading-tight font-semibold text-muted-foreground outline-none active:opacity-60 [@media(any-hover:hover)]:focus-visible:ring-3 [@media(any-hover:hover)]:focus-visible:ring-ring';

/** Below every entry: when it was, the way to answer it and, for a post, to all answers. */
export function ReplyRow({
	story,
	isMe,
	replies,
}: {
	story: Story;
	isMe: boolean;
	replies: Replies;
}) {
	const t = useTranslations('home.stories');
	const tFeed = useTranslations('home.feed');
	const post = postId(story);
	const expanded = replies.openFor === storyKey(story);
	const count = story.comments ?? 0;
	return (
		// Its lines stand close to the words although each target is 44 px high.
		<div className="-mt-1.5 -mb-3 flex min-h-[44px] flex-wrap items-center gap-x-4">
			<When timestamp={story.timestamp} />
			{/* Nobody mentions themselves in the chat; on the own post an answer goes to the others. */}
			{(!isMe || post) && (
				<button
					type="button"
					aria-expanded={expanded}
					aria-label={
						post
							? t('replyPostLabel', { name: story.memberName, self: isMe ? 'yes' : 'no' })
							: t('replyLabel', { name: story.memberName })
					}
					// The open field would close on blur and the tap would open it again.
					onPointerDown={(event) => {
						if (expanded) event.preventDefault();
					}}
					onClick={(event) => replies.toggle(story, event.currentTarget)}
					className={cn(quiet, expanded && 'text-foreground')}
				>
					{t('reply')}
				</button>
			)}
			{/* All of them stand below already when there are not more. */}
			{story.href && count > Math.min(replies.answers(story).length, ANSWERS_VISIBLE) && (
				<Link href={story.href} className={quiet}>
					{tFeed('comments', { count })}
				</Link>
			)}
		</div>
	);
}

function ReplyField({ story, replies }: { story: Story; replies: Replies }) {
	const t = useTranslations('home.stories');
	const { text, sending, error, write, submit } = useReplyField(story, replies);
	const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
	useEffect(() => () => clearTimeout(timer.current), []);
	const label = t(postId(story) ? 'replyPostPlaceholder' : 'replyPlaceholder');

	async function send(words: string) {
		if (await submit(words)) replies.close(story, true);
	}

	return (
		<form
			className="flex min-w-0 flex-col gap-1"
			onSubmit={(event: FormEvent) => {
				event.preventDefault();
				void send(text.trim());
			}}
			onKeyDown={(event) => {
				if (event.key === 'Escape') replies.close(story, true);
			}}
			onFocus={() => clearTimeout(timer.current)}
			onBlur={(event) => {
				// Another window came to the front: the field still has the focus of this one.
				if (document.activeElement === event.target) return;
				if (text.trim() || sending || error || event.currentTarget.contains(event.relatedTarget))
					return;
				timer.current = setTimeout(() => replies.close(story, false), CLOSE_AFTER_BLUR_MS);
			}}
		>
			{!text && <QuickReactions sending={sending} onPick={(emoji) => void send(emoji)} />}
			<div className="flex min-h-[52px] min-w-0 items-center gap-1 rounded-full bg-secondary px-1">
				<input
					// biome-ignore lint/a11y/noAutofocus: the field only appears after a tap on "reply".
					autoFocus
					value={text}
					onChange={(event) => write(event.target.value)}
					maxLength={500}
					enterKeyHint="send"
					autoComplete="off"
					aria-label={`${story.memberName}: ${label}`}
					placeholder={label}
					className="h-[52px] min-w-0 flex-1 rounded-full bg-transparent pl-4 text-base text-ellipsis outline-none placeholder:text-muted-foreground"
				/>
				<Button
					variant="ghost"
					size="icon"
					className="size-[44px] shrink-0"
					aria-label={t('replyClose')}
					onClick={() => replies.close(story, true)}
				>
					<CloseIcon className="size-[20px]" aria-hidden />
				</Button>
				{text.trim() && <SendButton sending={sending} />}
			</div>
			{error && (
				<p role="alert" className="px-4 pt-1 text-sm text-pretty text-destructive-text">
					{error}
				</p>
			)}
		</form>
	);
}

/** Below an entry: what was answered, by whom, and the field while it is open. */
export function FeedAnswers({ story, replies }: { story: Story; replies: Replies }) {
	const t = useTranslations('home.stories');
	const { wg, identity } = useWg();
	const reducedMotion = useReducedMotion();
	const field = useRef<HTMLDivElement>(null);
	const folded = { height: 0, opacity: 0 };
	// Only what comes in while the page is open slides in.
	const [opened] = useState(() => new Date().toISOString());
	return (
		<>
			<ul
				className="flex flex-col gap-2 not-empty:pt-2 not-empty:pb-1"
				aria-live="polite"
				aria-relevant="additions"
			>
				{replies
					.answers(story)
					.slice(-ANSWERS_VISIBLE)
					.map((answer) => (
						<li
							key={answer.timestamp}
							className={cn(
								'flex',
								answer.timestamp > opened &&
									'motion-safe:animate-in motion-safe:duration-200 motion-safe:fade-in motion-safe:slide-in-from-top-2',
							)}
						>
							<Link
								href={
									(postId(story) && story.href) || `/wg/${encodeURIComponent(wg.shareCode)}/chat`
								}
								className="flex min-w-0 flex-1 items-start gap-2.5 rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring"
							>
								<MemberAvatar name={answer.memberName} size={26} className="mt-0.5" />
								<span className="flex min-w-0 flex-1 flex-col leading-snug">
									<span className="line-clamp-3 text-meta break-words">
										<b className="font-bold">
											{answer.memberName === identity.name ? t('you') : answer.memberName}
										</b>{' '}
										{answer.text}
									</span>
									<When timestamp={answer.timestamp} />
								</span>
							</Link>
						</li>
					))}
			</ul>
			<AnimatePresence initial={false}>
				{replies.openFor === storyKey(story) && (
					<motion.div
						key="field"
						initial={folded}
						animate={{ height: 'auto', opacity: 1 }}
						exit={folded}
						transition={{ duration: reducedMotion ? 0 : 0.2, ease: [0.3, 0, 0.1, 1] }}
						ref={field}
						// The field takes the focus while it is still closed, so it is brought into view once open.
						onAnimationComplete={() =>
							field.current?.scrollIntoView({
								block: 'nearest',
								behavior: reducedMotion ? 'auto' : 'smooth',
							})
						}
						// The gap to the post belongs to the field, so it goes away together with it.
						className="-mx-1 -mt-3 scroll-mt-24 scroll-mb-[calc(var(--app-nav-height)+0.75rem)] overflow-clip px-1"
					>
						<div className="pt-3 pb-1">
							<ReplyField story={story} replies={replies} />
						</div>
					</motion.div>
				)}
			</AnimatePresence>
		</>
	);
}
