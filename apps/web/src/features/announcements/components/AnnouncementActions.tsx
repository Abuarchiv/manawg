'use client';

import { Check, Eye, Hand, type LucideIcon, MessageCircle } from 'lucide-react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { cn } from '@/shared/lib/cn';
import type { Announcement, ReactionKey } from './announcement-types';

export const REACTION_ICONS: Record<ReactionKey, LucideIcon> = {
	seen: Eye,
	take: Hand,
	ok: Check,
};

/** Icon and words without a ground; pressed it fills. On the yellow card every control is a pill. */
const QUIET =
	'px-2 text-sm font-medium [&_svg]:size-5 aria-pressed:bg-lemon aria-pressed:font-semibold group-data-featured/post:bg-secondary group-data-featured/post:px-3 group-data-featured/post:aria-pressed:bg-on-yellow group-data-featured/post:aria-pressed:text-white';
/** Taking something on is the one loud control of a post. */
const TAKE =
	'bg-yellow px-3.5 text-sm text-on-yellow hover:bg-yellow active:bg-yellow aria-pressed:bg-lemon aria-pressed:text-foreground group-data-featured/post:bg-on-yellow group-data-featured/post:text-white group-data-featured/post:aria-pressed:bg-secondary group-data-featured/post:aria-pressed:text-on-yellow';

interface PostReactionProps {
	reaction: ReactionKey;
	label: string;
	announcement: Announcement;
	actionSubject: string;
	/** Given during this visit: the check springs in. */
	touched: boolean;
	pending: boolean;
	/** Beside the loud control a number stands for its word, as with the replies. */
	countOnly?: boolean;
	onReact: (key: ReactionKey) => void;
}

function PostReaction({
	reaction,
	label,
	announcement,
	actionSubject,
	touched,
	pending,
	countOnly = false,
	onReact,
}: PostReactionProps) {
	const t = useTranslations('pinboard.footer');
	const active = announcement.myReactions.includes(reaction);
	const Icon = active ? Check : REACTION_ICONS[reaction];
	// Who takes care of it is named above, so only the other two are counted.
	const count = reaction === 'take' ? 0 : (announcement.reactionCounts[reaction] ?? 0);
	return (
		<Button
			variant="ghost"
			size="sm"
			className={cn(
				reaction === 'take' ? TAKE : QUIET,
				'aria-disabled:pointer-events-none aria-disabled:opacity-50',
			)}
			onClick={() => onReact(reaction)}
			aria-disabled={pending || undefined}
			aria-pressed={active}
			aria-label={t('reactionAria', { label, subject: actionSubject })}
		>
			{(reaction !== 'take' || active) && (
				<Icon
					data-icon="inline-start"
					strokeWidth={active ? 2.4 : 2}
					className={cn(active && touched && 'motion-safe:animate-story-check')}
					aria-hidden
				/>
			)}
			{!(countOnly && count > 0) && label}
			{count > 0 && <span>{count}</span>}
		</Button>
	);
}

/** What the post is waiting for: somebody takes it on, somebody closes it, or its own page. */
export interface PostMain {
	take: PostReactionProps | null;
	resolve: { pending: boolean; onResolve: () => void } | null;
	/** The page an automatic post belongs to; null for a post written by hand. */
	source: { href: string; label: string } | null;
}

export function PostMainActions({
	take,
	resolve,
	source,
	actionSubject,
}: PostMain & { actionSubject: string }) {
	const t = useTranslations('pinboard');
	return (
		<div className="ml-auto flex min-w-0 flex-wrap items-center justify-end gap-1.5">
			{take && <PostReaction {...take} />}
			{resolve && (
				<Button
					variant="secondary"
					size="sm"
					className="text-sm"
					disabled={resolve.pending}
					onClick={resolve.onResolve}
					aria-label={t('footer.resolveAria', { subject: actionSubject })}
				>
					{resolve.pending && <Spinner data-icon="inline-start" aria-hidden />}
					{t('footer.resolve')}
				</Button>
			)}
			{source && (
				<Button
					variant="secondary"
					size="sm"
					className="text-sm"
					nativeButton={false}
					render={<Link href={source.href} />}
					aria-label={t('card.openSourceAria', { source: source.label, subject: actionSubject })}
				>
					{t('card.openSource', { source: source.label })}
				</Button>
			)}
		</div>
	);
}

/** What one can do with a post: talk about it, acknowledge it, and its main action on the right. */
export function AnnouncementActions({
	replies,
	hasReplyDraft,
	actionSubject,
	reactions,
	main,
	onOpenThread,
}: {
	replies: number;
	hasReplyDraft: boolean;
	actionSubject: string;
	/** The quiet ones; taking it on is part of `main`. */
	reactions: PostReactionProps[];
	main: PostMain;
	onOpenThread: () => void;
}) {
	const t = useTranslations('pinboard.footer');
	const label = t('replies', { count: replies });
	const buttons = Object.values(main).filter(Boolean).length;
	return (
		// Above the surface that opens the replies.
		<div className="relative flex min-w-0 flex-wrap items-center gap-x-1 gap-y-2 not-group-data-featured/post:-ml-2 group-data-featured/post:gap-x-2">
			<Button
				variant="ghost"
				size="sm"
				className={QUIET}
				onClick={onOpenThread}
				aria-haspopup="dialog"
				aria-label={t(hasReplyDraft ? 'draftAria' : 'repliesAria', {
					label,
					subject: actionSubject,
				})}
			>
				<span data-icon="inline-start" className="relative">
					<MessageCircle aria-hidden />
					{/* Only a dot, so the row keeps its width while a reply is being written. */}
					{hasReplyDraft && (
						<span
							aria-hidden
							className="absolute -top-0.75 -right-0.75 size-2 rounded-full bg-yellow ring-[1.5px] ring-foreground"
						/>
					)}
				</span>
				{replies > 0 ? (
					replies
				) : (
					// Two buttons beside it leave no room for the word, unless they wrap below.
					<span className={cn(buttons > 1 && 'hidden @max-[17.5rem]:inline')}>{label}</span>
				)}
			</Button>
			{reactions.map((reaction) => (
				<PostReaction key={reaction.reaction} {...reaction} />
			))}
			{buttons > 0 && <PostMainActions {...main} actionSubject={actionSubject} />}
		</div>
	);
}
