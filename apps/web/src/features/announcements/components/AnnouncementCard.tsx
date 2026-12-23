'use client';

import { Check, MessageCircle, Pin } from 'lucide-react';
import * as m from 'motion/react-m';
import dynamic from 'next/dynamic';
import { useLocale, useTranslations } from 'next-intl';
import { memo, type ReactElement, useEffect, useRef, useState } from 'react';
import { MemberAvatar } from '@/components/wg/MemberAvatar';
import { type SwipeAction, SwipeRow } from '@/components/wg/SwipeRow';
import { buildDraftKey } from '@/core/offline/drafts';
import {
	pickReactionOptions,
	REACTION_OPTIONS,
} from '@/features/announcements/announcement-card-model';
import type { AnnouncementEditResult } from '@/features/announcements/announcement-edits';
import { buildAnnouncementPrefill } from '@/features/announcements/announcement-prefill';
import type { Locale } from '@/shared/i18n/locale';
import type { Message } from '@/shared/i18n/message';
import { cn } from '@/shared/lib/cn';
import type { MemberInfo } from '@/shared/lib/member-types';
import { usePreload } from '@/shared/lib/use-preload';
import { AnnouncementActions, type PostMain, REACTION_ICONS } from './AnnouncementActions';
import { AnnouncementActionsMenu } from './AnnouncementActionsMenu';
import { AnnouncementBody } from './AnnouncementBody';
import { AnnouncementDeleteDialog, focusBoardIfLost } from './AnnouncementDeleteDialog';
import type { Announcement, AnnouncementKind, ReactionKey } from './announcement-types';
import { actionLabelSubject } from './CommentRow';
import { LastReply } from './LastReply';
import { PostAuthor, PostMeta } from './PostAuthor';
import { useCommentDraft } from './use-comment-draft';

const AnnouncementThread = dynamic(
	() => import('./AnnouncementThread').then((module) => module.AnnouncementThread),
	{ ssr: false },
);
const loadEdit = () =>
	import('./AnnouncementEditDrawer').then((module) => module.AnnouncementEditDrawer);
const AnnouncementEditDrawer = dynamic(loadEdit, { ssr: false });

/**
 * Yellow card with the light of a window in the corner. It stays yellow in dark mode, so the
 * tokens its text, pills and focus rings use are set to their values on yellow.
 */
const FEATURED_CARD =
	'@container relative mx-4 mb-4 flex flex-col gap-4 overflow-hidden rounded-3xl bg-yellow bg-[radial-gradient(ellipse_at_92%_0%,#ffe993,transparent_62%)] p-4 text-on-yellow [--accent:rgb(255_255_255/0.75)] [--border:rgb(23_24_26/0.14)] [--foreground:var(--on-yellow)] [--muted-foreground:#5f4f0d] [--muted:rgb(255_255_255/0.45)] [--ring:var(--on-yellow)] [--secondary-foreground:var(--on-yellow)] [--secondary:rgb(255_255_255/0.6)]';

interface AnnouncementCardProps {
	announcement: Announcement;
	author: MemberInfo;
	/** The one pinned post shown as the yellow card at the top of the board. */
	featured: boolean;
	deletePending: boolean;
	pinPending: boolean;
	statusPending: boolean;
	/** Comma-separated reactions with a request in flight (a string, not a function, so memo holds). */
	pendingReactions: string;
	onDelete: (announcement: Announcement) => Promise<Message | null>;
	onTogglePinned: (announcement: Announcement) => void;
	onResolve: (announcement: Announcement) => void;
	onEdit: (
		announcement: Announcement,
		next: { content: string; kind: AnnouncementKind },
	) => Promise<AnnouncementEditResult>;
	onToggleReaction: (announcement: Announcement, reaction: ReactionKey) => void;
	onAddComment: (announcement: Announcement, content: string) => Promise<boolean>;
	onUpdateComment: (
		announcement: Announcement,
		commentId: string,
		content: string,
	) => Promise<boolean>;
	onDeleteComment: (announcement: Announcement, commentId: string) => Promise<boolean>;
	currentMemberId: string;
	isAdmin: boolean;
	shareCode: string;
	highlighted: boolean;
}

export const AnnouncementCard = memo(function AnnouncementCard({
	announcement,
	author,
	featured,
	deletePending,
	pinPending,
	statusPending,
	pendingReactions,
	onDelete,
	onTogglePinned,
	onResolve,
	onEdit,
	onToggleReaction,
	onAddComment,
	onUpdateComment,
	onDeleteComment,
	currentMemberId,
	isAdmin,
	shareCode,
	highlighted,
}: AnnouncementCardProps): ReactElement {
	usePreload(loadEdit);
	const t = useTranslations('pinboard');
	const locale = useLocale() as Locale;
	const reactionPending = (key: ReactionKey): boolean => pendingReactions.includes(key);
	const bodyText = announcement.content.trim();
	const [deleteOpen, setDeleteOpen] = useState(false);
	const [editOpen, setEditOpen] = useState(false);
	// Every opening is a fresh form, and the last one stays mounted while its sheet slides out.
	const [editCount, setEditCount] = useState(0);
	const [threadOpen, setThreadOpen] = useState(false);
	const [touchedReactions, setTouchedReactions] = useState<ReactionKey[]>([]);
	const draftKey = `${buildDraftKey(shareCode, currentMemberId, 'announcement')}:${announcement.id}`;
	const replyDraft = useCommentDraft(`${draftKey}:reply`);
	const lastReply = announcement.comments.at(-1);
	// Set by the actions that can take the post off the board under the viewer's finger.
	const mayLeaveRef = useRef(false);
	useEffect(
		() => () => {
			if (mayLeaveRef.current) focusBoardIfLost();
		},
		[],
	);

	const isPinned = Boolean(announcement.pinnedAt);
	const isAuthor = announcement.authorMemberId === currentMemberId;
	const isTaker = announcement.myReactions.includes('take');
	// Once somebody else has it, the same tap means helping them.
	const joins = announcement.takers.some((taker) => taker.memberId !== currentMemberId);
	const reactionLabel = (key: ReactionKey): string =>
		t(key === 'take' && joins ? 'reaction.join' : `reaction.${key}`);
	const isManual = announcement.source === 'manual';
	const canModerate = isAuthor || isAdmin;
	// Author or admin rewrite a post, but only one typed by hand (not system posts).
	const canEdit = canModerate && isManual;
	const source =
		announcement.source !== 'manual' && announcement.sourcePath
			? {
					href: `/wg/${encodeURIComponent(shareCode)}${announcement.sourcePath}`,
					label: t(`source.${announcement.source}`),
				}
			: null;
	const actionSubject = actionLabelSubject(bodyText, t('subject.emptyPost'));
	// The author asked the others, and an automatic post is answered on its own page: there a
	// reaction only shows once somebody gave it.
	const asksViewer = !isAuthor && !source;
	const { visible } = pickReactionOptions(announcement, touchedReactions);
	const visibleReactions = visible.filter(
		(key) =>
			// Somebody can still take it on: then nobody needs to press "seen" first.
			(asksViewer && (key === 'take' || !visible.includes('take'))) ||
			announcement.myReactions.includes(key) ||
			touchedReactions.includes(key) ||
			(key !== 'take' && (announcement.reactionCounts[key] ?? 0) > 0),
	);
	const wantedReaction =
		announcement.kind === 'info' ? 'seen' : announcement.kind === 'decision' ? 'ok' : 'take';
	// Infos and decisions fade out by themselves; everything else is closed by whoever asked or
	// took it on. Admins find it in the menu.
	const showResolve =
		(isAuthor || isTaker) && announcement.kind !== 'info' && announcement.kind !== 'decision';
	const busy =
		deletePending ||
		pinPending ||
		statusPending ||
		REACTION_OPTIONS.some(({ key }) => reactionPending(key));

	function react(key: ReactionKey) {
		if (reactionPending(key)) return;
		mayLeaveRef.current = true;
		setTouchedReactions((current) => (current.includes(key) ? current : [...current, key]));
		onToggleReaction(announcement, key);
	}

	function resolve() {
		if (statusPending) return;
		mayLeaveRef.current = true;
		onResolve(announcement);
	}

	/** Swiping right does what the post asks for; the last step takes it off the board. */
	function mainSwipe(): SwipeAction | undefined {
		if (showResolve) {
			// Whoever took it on did so with this very swipe: a second one must not close it for all.
			if (!isAuthor) return undefined;
			return {
				icon: Check,
				label: t('footer.resolve'),
				leaves: true,
				onCommit: resolve,
			};
		}
		// A question nobody has taken on is only read, as its button says.
		const key =
			wantedReaction === 'take' && !visibleReactions.includes('take') ? 'seen' : wantedReaction;
		if (source || announcement.myReactions.includes(key)) return undefined;
		return {
			icon: REACTION_ICONS[key],
			label: t(key === 'take' && joins ? 'swipe.join' : `swipe.${key}`),
			leaves: wantedReaction !== 'take' && !isPinned,
			onCommit: () => react(key),
		};
	}

	const reactionProps = (key: ReactionKey) => ({
		reaction: key,
		label: reactionLabel(key),
		announcement,
		actionSubject,
		touched: touchedReactions.includes(key),
		pending: reactionPending(key),
		onReact: react,
	});
	const main: PostMain = {
		take: visibleReactions.includes('take') ? reactionProps('take') : null,
		resolve: showResolve ? { pending: statusPending, onResolve: resolve } : null,
		source,
	};
	const controls = (
		<div className="relative -mr-2 ml-auto flex shrink-0 items-center gap-1 self-start group-data-featured/post:mr-0">
			{isPinned && (
				<span
					role="img"
					aria-label={t('card.pinned')}
					className="flex size-8 items-center justify-center"
				>
					<Pin className="size-5 rotate-45" aria-hidden />
				</span>
			)}
			<AnnouncementActionsMenu
				actionSubject={actionSubject}
				shareCode={shareCode}
				bodyText={bodyText}
				prefill={isManual ? buildAnnouncementPrefill(bodyText, locale) : null}
				// The menu holds what the row does not show.
				reaction={source || visibleReactions.includes(wantedReaction) ? null : wantedReaction}
				reactionPending={reactionPending}
				reactionLabel={reactionLabel}
				isTaker={isTaker}
				isPinned={isPinned}
				canModerate={canModerate}
				canEdit={canEdit}
				canResolve={(canModerate || isTaker) && !showResolve}
				deletePending={deletePending}
				pinPending={pinPending}
				statusPending={statusPending}
				onReact={react}
				onTogglePinned={() => onTogglePinned(announcement)}
				onResolve={resolve}
				onEdit={() => {
					setEditCount((count) => count + 1);
					setEditOpen(true);
				}}
				onDelete={() => setDeleteOpen(true)}
			/>
		</div>
	);
	const content = (
		<>
			<AnnouncementBody
				announcement={announcement}
				bodyText={bodyText}
				actionSubject={actionSubject}
				featured={featured}
				buttonBelow={Object.values(main).some(Boolean)}
				busy={busy}
				currentMemberId={currentMemberId}
				justTaken={isTaker && touchedReactions.includes('take')}
			/>
			<AnnouncementActions
				replies={announcement.comments.length}
				hasReplyDraft={replyDraft.restored}
				actionSubject={actionSubject}
				reactions={visibleReactions
					.filter((key) => key !== 'take')
					.map((key) => ({ ...reactionProps(key), countOnly: main.take !== null }))}
				main={main}
				onOpenThread={() => setThreadOpen(true)}
			/>
		</>
	);
	// Tapping the post itself opens its replies. A shortcut for fingers: the button says it in words.
	const surface = (
		<button
			type="button"
			aria-hidden
			tabIndex={-1}
			onClick={() => setThreadOpen(true)}
			className="absolute inset-0 transition-colors duration-150 active:bg-foreground/5"
		/>
	);

	return (
		<m.li
			id={`announcement-${announcement.id}`}
			data-featured={featured || undefined}
			aria-busy={busy}
			initial={{ height: 0, opacity: 0 }}
			animate={{ height: 'auto', opacity: 1 }}
			exit={{ height: 0, opacity: 0 }}
			transition={{ duration: 0.24, ease: [0.3, 0, 0.1, 1] }}
			className="group/post scroll-mt-24 overflow-hidden border-t border-border data-featured:border-t-0 [[data-featured]+&]:border-t-0"
		>
			<SwipeRow
				right={mainSwipe()}
				left={{
					icon: MessageCircle,
					label: t('swipe.reply'),
					onCommit: () => setThreadOpen(true),
				}}
			>
				{featured ? (
					<div className={FEATURED_CARD}>
						{surface}
						<PostAuthor announcement={announcement} name={author.name}>
							{controls}
						</PostAuthor>
						{content}
						{lastReply && (
							<LastReply
								comment={lastReply}
								className="-mx-4 -mb-4 border-t border-border bg-muted px-2.5 py-3"
							/>
						)}
					</div>
				) : (
					<div
						className={cn(
							'relative px-4 pt-4 pb-3 transition-colors duration-500',
							highlighted && 'bg-lemon/50',
						)}
					>
						{surface}
						<div className="flex min-w-0 gap-2.5">
							<div className="flex shrink-0 flex-col items-center gap-1.5">
								<MemberAvatar name={author.name} size={42} />
								{lastReply && <span className="mb-1.5 w-0.5 flex-1 rounded-full bg-border" />}
							</div>
							<div className="@container flex min-w-0 flex-1 flex-col gap-2">
								<div className="flex min-w-0 flex-wrap items-start gap-2">
									<p className="flex min-w-0 flex-1 basis-20 flex-wrap items-baseline gap-x-2">
										<span className="min-w-0 text-body font-semibold [overflow-wrap:anywhere]">
											{author.name}
										</span>
										<PostMeta announcement={announcement} />
									</p>
									<div className="-my-2.5 ml-auto">{controls}</div>
								</div>
								{content}
							</div>
						</div>
						{lastReply && <LastReply comment={lastReply} className="pb-1" />}
					</div>
				)}
			</SwipeRow>
			<AnnouncementThread
				open={threadOpen}
				onOpenChange={setThreadOpen}
				announcement={announcement}
				authorName={author.name}
				actionSubject={actionSubject}
				currentMemberId={currentMemberId}
				isAdmin={isAdmin}
				draftKey={draftKey}
				replyDraft={replyDraft}
				main={main}
				onAddComment={(text) => onAddComment(announcement, text)}
				onUpdateComment={(commentId, text) => onUpdateComment(announcement, commentId, text)}
				onDeleteComment={(commentId) => onDeleteComment(announcement, commentId)}
			/>
			{editCount > 0 && (
				<AnnouncementEditDrawer
					key={editCount}
					open={editOpen}
					onOpenChange={setEditOpen}
					announcement={announcement}
					onSave={(base, next) => onEdit(base, next)}
				/>
			)}
			<AnnouncementDeleteDialog
				open={deleteOpen}
				onOpenChange={setDeleteOpen}
				actionSubject={actionSubject}
				deletePending={deletePending}
				onDelete={() => onDelete(announcement)}
			/>
		</m.li>
	);
});
