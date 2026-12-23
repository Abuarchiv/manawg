'use client';

import { MessageCircle, Pin } from 'lucide-react';
import * as m from 'motion/react-m';
import dynamic from 'next/dynamic';
import { useTranslations } from 'next-intl';
import { memo, type ReactElement, useState } from 'react';
import { MemberAvatar } from '@/components/wg/MemberAvatar';
import { SwipeRow } from '@/components/wg/SwipeRow';
import { buildDraftKey } from '@/core/offline/drafts';
import type { AnnouncementEditResult } from '@/features/announcements/announcement-edits';
import { splitAppointment } from '@/features/announcements/appointment';
import type { Message } from '@/shared/i18n/message';
import { cn } from '@/shared/lib/cn';
import type { MemberInfo } from '@/shared/lib/member-types';
import { usePreload } from '@/shared/lib/use-preload';
import { AnnouncementActions, type PostMain } from './AnnouncementActions';
import { AnnouncementActionsMenu } from './AnnouncementActionsMenu';
import { AnnouncementBody } from './AnnouncementBody';
import { AnnouncementDeleteDialog } from './AnnouncementDeleteDialog';
import type { Announcement, AnnouncementKind, ReactionKey } from './announcement-types';
import { actionLabelSubject } from './CommentRow';
import { LastReply } from './LastReply';
import { PostAuthor, PostMeta } from './PostAuthor';
import { PostTakers } from './PostTakers';
import { useCommentDraft } from './use-comment-draft';
import { tapCounts, usePostActions } from './use-post-actions';

const loadThread = () =>
	import('./AnnouncementThread').then((module) => module.AnnouncementThread);
const AnnouncementThread = dynamic(loadThread, { ssr: false });
const loadEdit = () =>
	import('./AnnouncementEditDrawer').then((module) => module.AnnouncementEditDrawer);
const AnnouncementEditDrawer = dynamic(loadEdit, { ssr: false });
const loadReuse = () => import('./PostReuseSheet').then((module) => module.PostReuseSheet);
const PostReuseSheet = dynamic(loadReuse, { ssr: false });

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
	usePreload(loadThread);
	usePreload(loadEdit);
	usePreload(loadReuse);
	const t = useTranslations('pinboard');
	const content = announcement.content.trim();
	const { text: bodyText, appointment } = splitAppointment(content);
	const [deleteOpen, setDeleteOpen] = useState(false);
	const [editOpen, setEditOpen] = useState(false);
	// Every opening is a fresh form, and the last one stays mounted while its sheet slides out.
	const [editCount, setEditCount] = useState(0);
	const [reuseOpen, setReuseOpen] = useState(false);
	const [reuseCount, setReuseCount] = useState(0);
	const [threadOpen, setThreadOpen] = useState(false);
	const draftKey = `${buildDraftKey(shareCode, currentMemberId, 'announcement')}:${announcement.id}`;
	const replyDraft = useCommentDraft(`${draftKey}:reply`);
	const lastReply = announcement.comments.at(-1);

	const isPinned = Boolean(announcement.pinnedAt);
	const isManual = announcement.source === 'manual';
	const source =
		announcement.source !== 'manual' && announcement.sourcePath
			? {
					href: `/wg/${encodeURIComponent(shareCode)}${announcement.sourcePath}`,
					label: t(`source.${announcement.source}`),
				}
			: null;
	const actionSubject = actionLabelSubject(bodyText, t('subject.emptyPost'));
	const actions = usePostActions({
		announcement,
		actionSubject,
		hasSource: source !== null,
		currentMemberId,
		pendingReactions,
		statusPending,
		onToggleReaction,
		onResolve,
	});
	const canModerate = actions.isAuthor || isAdmin;
	const busy = deletePending || pinPending || statusPending || pendingReactions !== '';
	const resolve = { pending: statusPending, onResolve: actions.resolve };
	const main: PostMain = {
		take: actions.offersTake ? actions.take : null,
		// Whoever took it on finds this in the menu and in the replies: on the board it would stand
		// where a moment ago the button was that they tapped.
		resolve: actions.isAuthor && actions.isTopic ? resolve : null,
		source,
	};
	const takers = (
		<PostTakers
			takers={announcement.takers}
			currentMemberId={currentMemberId}
			take={actions.take}
		/>
	);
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
				content={content}
				reaction={actions.hidden}
				isPinned={isPinned}
				canModerate={canModerate}
				// Author or admin rewrite a post, but only one typed by hand (not system posts).
				canEdit={canModerate && isManual}
				canResolve={(canModerate || actions.isTaker) && !main.resolve}
				canReuse={isManual && bodyText !== ''}
				deletePending={deletePending}
				pinPending={pinPending}
				statusPending={statusPending}
				onTogglePinned={() => actions.act(() => onTogglePinned(announcement))}
				onResolve={actions.resolve}
				onEdit={() => {
					setEditCount((count) => count + 1);
					setEditOpen(true);
				}}
				onReuse={() => {
					setReuseCount((count) => count + 1);
					setReuseOpen(true);
				}}
				onDelete={() => setDeleteOpen(true)}
			/>
		</div>
	);
	const body = (
		<>
			<AnnouncementBody
				announcement={announcement}
				bodyText={bodyText}
				appointment={appointment}
				actionSubject={actionSubject}
				featured={featured}
				busy={busy}
			>
				{takers}
			</AnnouncementBody>
			<AnnouncementActions
				replies={announcement.comments.length}
				hasReplyDraft={replyDraft.restored}
				actionSubject={actionSubject}
				reactions={actions.quiet}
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
			onClick={() => tapCounts() && setThreadOpen(true)}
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
				right={actions.mainSwipe()}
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
						{body}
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
								{body}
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
				bodyText={bodyText}
				appointment={appointment}
				authorName={author.name}
				actionSubject={actionSubject}
				currentMemberId={currentMemberId}
				isAdmin={isAdmin}
				draftKey={draftKey}
				replyDraft={replyDraft}
				takers={announcement.takers.length > 0 ? takers : null}
				main={{
					...main,
					resolve: (actions.isAuthor || actions.isTaker) && actions.isTopic ? resolve : null,
				}}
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
					authorName={author.name}
					actionSubject={actionSubject}
					draftKey={`${draftKey}:edit`}
					onSave={onEdit}
				/>
			)}
			{reuseCount > 0 && (
				<PostReuseSheet
					key={`reuse-${reuseCount}`}
					open={reuseOpen}
					onOpenChange={setReuseOpen}
					text={bodyText}
					hasAppointment={appointment !== null}
					actionSubject={actionSubject}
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
