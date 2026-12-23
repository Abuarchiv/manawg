'use client';

import { MessageCircle, X } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import {
	type FormEvent,
	type MouseEvent,
	type PointerEvent,
	useEffect,
	useRef,
	useState,
} from 'react';
import { Button } from '@/components/ui/button';
import { MemberAvatar } from '@/components/wg/MemberAvatar';
import { useWg } from '@/components/wg/WgContextProvider';
import type { Story } from '@/composition/stories';
import { cn } from '@/shared/lib/cn';
import { type FeedReply, storyKey } from '../_hooks/use-feed-reply';
import { useReplySend } from '../_hooks/use-reply-send';
import { QuickReactions, SendButton } from './ReplyParts';

/** A tap elsewhere has to arrive before the page below the empty field moves up. */
const CLOSE_AFTER_BLUR_MS = 180;

/** The way to answer: a round button at the end of a line, or the words below a picture. */
export function ReplyTrigger({
	story,
	reply,
	variant,
	className,
}: {
	story: Story;
	reply: FeedReply;
	variant: 'icon' | 'text';
	className?: string | undefined;
}) {
	const t = useTranslations('home.stories');
	const expanded = reply.openFor === storyKey(story);
	const props = {
		'aria-expanded': expanded,
		// The open field would close on blur and the tap would open it again.
		onPointerDown: (event: PointerEvent) => {
			if (expanded) event.preventDefault();
		},
		onClick: (event: MouseEvent<HTMLElement>) => reply.toggle(story, event.currentTarget),
	};
	if (variant === 'icon')
		return (
			<Button
				{...props}
				variant="secondary"
				size="icon"
				className={cn('size-[44px] shrink-0', className)}
				aria-label={t('replyLabel', { name: story.memberName })}
			>
				<MessageCircle className={cn('size-[20px]', expanded && 'fill-current')} aria-hidden />
			</Button>
		);
	return (
		<button
			{...props}
			type="button"
			className={cn(
				'relative z-2 -my-2 -ml-2 flex min-h-11 items-center gap-2 self-start rounded-full px-2 text-left text-sm leading-tight font-semibold outline-none active:opacity-60 [@media(any-hover:hover)]:focus-visible:ring-3 [@media(any-hover:hover)]:focus-visible:ring-ring',
				className,
			)}
		>
			<MessageCircle className={cn('size-5 shrink-0', expanded && 'fill-current')} aria-hidden />
			<span className="min-w-0 break-words hyphens-auto">{t('replyPlaceholder')}</span>
		</button>
	);
}

function ReplyField({ story, reply }: { story: Story; reply: FeedReply }) {
	const t = useTranslations('home.stories');
	const [text, setText] = useState('');
	const { sending, send } = useReplySend(story);
	const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
	useEffect(() => () => clearTimeout(timer.current), []);

	async function submit(words: string) {
		if (await send(words)) reply.markSent(story, words);
	}

	return (
		<form
			className="flex min-w-0 flex-col gap-1"
			onSubmit={(event: FormEvent) => {
				event.preventDefault();
				void submit(text.trim());
			}}
			onKeyDown={(event) => {
				if (event.key === 'Escape') reply.close(story, true);
			}}
			onFocus={() => clearTimeout(timer.current)}
			onBlur={(event) => {
				// Another window came to the front: the field still has the focus of this one.
				if (document.activeElement === event.target) return;
				if (text.trim() || sending || event.currentTarget.contains(event.relatedTarget)) return;
				timer.current = setTimeout(() => reply.close(story, false), CLOSE_AFTER_BLUR_MS);
			}}
		>
			{!text && <QuickReactions sending={sending} onPick={(emoji) => void submit(emoji)} />}
			<div className="flex min-h-13 min-w-0 items-center gap-1 rounded-full bg-secondary px-1">
				<input
					// biome-ignore lint/a11y/noAutofocus: the field only appears after a tap on "reply".
					autoFocus
					value={text}
					onChange={(event) => setText(event.target.value)}
					maxLength={500}
					enterKeyHint="send"
					autoComplete="off"
					aria-label={t('replyLabel', { name: story.memberName })}
					placeholder={t('replyTo', { name: story.memberName })}
					className="h-13 min-w-0 flex-1 rounded-full bg-transparent text-ellipsis pl-4 text-base outline-none placeholder:text-muted-foreground"
				/>
				<Button
					variant="ghost"
					size="icon"
					className="size-11 shrink-0"
					aria-label={t('replyClose')}
					onClick={() => reply.close(story, true)}
				>
					<X className="size-5" aria-hidden />
				</Button>
				{text.trim() && <SendButton sending={sending} />}
			</div>
		</form>
	);
}

/** Below the post: the field while it is open, and what was answered, as it stands in the chat. */
export function FeedReplies({ stories, reply }: { stories: Story[]; reply: FeedReply }) {
	const t = useTranslations('home.stories');
	const { wg, identity } = useWg();
	const reducedMotion = useReducedMotion();
	const field = useRef<HTMLDivElement>(null);
	const open = stories.find((story) => storyKey(story) === reply.openFor);
	const answered = stories.filter((story) => reply.sent.has(storyKey(story)));
	const folded = { height: 0, opacity: 0 };
	return (
		<>
			<div role="status" className="contents">
				{answered.map((story) => (
					<Link
						key={storyKey(story)}
						href={`/wg/${encodeURIComponent(wg.shareCode)}/chat`}
						className="flex min-h-11 items-center gap-2.5 rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring motion-safe:animate-in motion-safe:duration-200 motion-safe:fade-in motion-safe:slide-in-from-top-2"
					>
						<MemberAvatar name={identity.name} size={32} />
						<span className="min-w-0 flex-1 leading-tight">
							<span className="line-clamp-3 text-body break-words">
								<b className="font-bold">{t('you')}</b> {reply.sent.get(storyKey(story))}
							</span>
							<span className="block text-meta text-muted-foreground">{t('replySent')}</span>
						</span>
					</Link>
				))}
			</div>
			<AnimatePresence initial={false}>
				{open && (
					<motion.div
						key={storyKey(open)}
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
							<ReplyField story={open} reply={reply} />
						</div>
					</motion.div>
				)}
			</AnimatePresence>
		</>
	);
}
