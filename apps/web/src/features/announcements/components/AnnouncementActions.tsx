'use client';

import { Check, type LucideIcon, MessageCircle } from 'lucide-react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { cn } from '@/shared/lib/cn';
import type { Announcement, ReactionKey } from './announcement-types';

/** Icon and words without a ground; pressed it fills. On the yellow card every control is a pill. */
const QUIET =
	'px-2 text-sm font-medium [&_svg]:size-5 aria-pressed:bg-lemon aria-pressed:font-semibold group-data-featured/post:bg-secondary group-data-featured/post:px-3 group-data-featured/post:aria-pressed:bg-on-yellow group-data-featured/post:aria-pressed:text-white';
/** Taking something on is the one loud control of a post. */
const TAKE =
	'ml-auto bg-yellow px-3.5 text-sm text-on-yellow hover:bg-yellow active:bg-yellow group-data-featured/post:bg-on-yellow group-data-featured/post:text-white';

export interface PostReactionProps {
	reaction: ReactionKey;
	label: string;
	icon: LucideIcon;
	announcement: Announcement;
	actionSubject: string;
	/** Given during this visit: the check springs in. */
	touched: boolean;
	pending: boolean;
	offline: boolean;
	/** The author only reads how many it were. */
	readOnly: boolean;
	/** The post goes with it, so how many did the same does not matter. */
	leaves: boolean;
	onReact: (key: ReactionKey) => void;
}

function PostReaction({
	reaction,
	label,
	icon,
	announcement,
	actionSubject,
	touched,
	pending,
	offline,
	readOnly,
	leaves,
	countOnly = false,
	onReact,
}: PostReactionProps & {
	/** Where somebody takes it on, a number stands for its word, as with the replies. */
	countOnly?: boolean;
}) {
	const t = useTranslations('pinboard.footer');
	const active = announcement.myReactions.includes(reaction);
	const Icon = active ? Check : icon;
	const loud = reaction === 'take';
	// Who takes care of it is named above, so only the other two are counted.
	const count = loud ? 0 : (announcement.reactionCounts[reaction] ?? 0);
	if (readOnly) {
		return (
			<span className="flex min-w-0 flex-wrap items-center gap-1.5 px-2 text-sm font-medium">
				<Icon className="size-4" aria-hidden />
				{label} <span>{count}</span>
			</span>
		);
	}
	return (
		<Button
			variant="ghost"
			size="sm"
			className={cn(loud ? TAKE : QUIET, 'aria-disabled:opacity-50')}
			onClick={() => onReact(reaction)}
			data-take={loud ? announcement.id : undefined}
			aria-disabled={pending || offline || undefined}
			aria-pressed={active}
			aria-label={t('reactionAria', { label, subject: actionSubject })}
		>
			{pending ? (
				<Spinner data-icon="inline-start" aria-hidden />
			) : (
				!loud && (
					<Icon
						data-icon="inline-start"
						strokeWidth={active ? 2.4 : 2}
						className={cn(
							active && touched && 'motion-safe:animate-story-check',
							// With large text word and number fill the pill.
							count > 0 && 'group-data-featured/post:@max-[14rem]:hidden',
						)}
						aria-hidden
					/>
				)
			)}
			{!(countOnly && count > 0) && label}
			{count > 0 && !leaves && <span>{count}</span>}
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
	className,
}: PostMain & { actionSubject: string; className?: string }) {
	const t = useTranslations('pinboard');
	return (
		<div className={cn('flex min-w-0 flex-wrap items-center gap-1.5', className)}>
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
			{take && <PostReaction {...take} />}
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
	const hasMain = Object.values(main).some(Boolean);
	const beside = reactions.length + (hasMain ? 1 : 0);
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
					<span className={cn(beside > 1 && 'hidden @max-[17.5rem]:inline')}>{label}</span>
				)}
			</Button>
			{reactions.map((reaction) => (
				<PostReaction
					key={reaction.reaction}
					{...reaction}
					countOnly={main.take !== null || reaction.announcement.takers.length > 0}
				/>
			))}
			{hasMain && (
				<PostMainActions {...main} actionSubject={actionSubject} className="ml-auto justify-end" />
			)}
		</div>
	);
}
