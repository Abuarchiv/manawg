'use client';

import * as m from 'motion/react-m';
import dynamic from 'next/dynamic';
import { useTranslations } from 'next-intl';
import { memo, type ReactElement, useState } from 'react';
import { ChatIcon, PinIcon } from '@/components/ui/icons';
import { MemberAvatar } from '@/components/wg/MemberAvatar';
import { SwipeRow } from '@/components/wg/SwipeRow';
import { buildDraftKey } from '@/core/offline/drafts';
import type { AnnouncementEditResult } from '@/features/announcements/announcement-edits';
import { splitAppointment } from '@/features/announcements/appointment';
import type { Message } from '@/shared/i18n/message';
import { cn } from '@/shared/lib/cn';
import type { MemberInfo } from '@/shared/lib/member-types';
import { usePreload } from '@/shared/lib/use-preload';
import { whenOnline } from '@/shared/lib/when-online';
import { AnnouncementActions, type PostMain } from './AnnouncementActions';
import { AnnouncementActionsMenu } from './AnnouncementActionsMenu';
import { AnnouncementBody } from './AnnouncementBody';
import { AnnouncementDeleteDialog } from './AnnouncementDeleteDialog';
import { actionLabelSubject } from './action-label-subject';
import type { Announcement, AnnouncementKind, ReactionKey } from './announcement-types';
import { LastReply } from './LastReply';
import { AuthorName, PostMeta } from './PostAuthor';
import { PostTakers } from './PostTakers';
import { useCommentDraft } from './use-comment-draft';
import { tapCounts, usePostActions } from './use-post-actions';

const loadThread = () => import('./AnnouncementThread').then((module) => module.AnnouncementThread);
const AnnouncementThread = dynamic(whenOnline(loadThread), { ssr: false });
const loadEdit = () =>
	import('./AnnouncementEditDrawer').then((module) => module.AnnouncementEditDrawer);
const AnnouncementEditDrawer = dynamic(whenOnline(loadEdit), { ssr: false });
const loadReuse = () => import('./PostReuseSheet').then((module) => module.PostReuseSheet);
const PostReuseSheet = dynamic(whenOnline(loadReuse), { ssr: false });

interface AnnouncementCardProps {
	announcement: Announcement;
	author: MemberInfo;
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
					// Somebody asking for a swap waits for a yes: straight to the sheet with that button.
					href: `/wg/${encodeURIComponent(shareCode)}${
						announcement.source === 'chore_swap'
							? announcement.sourcePath.replace('?highlight=', '?chore=')
							: announcement.sourcePath
					}`,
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
		<div className="relative -mr-2 ml-auto flex shrink-0 items-center gap-1 self-start">
			{isPinned && (
				<span
					role="img"
					aria-label={t('card.pinned')}
					className="flex size-8 items-center justify-center"
				>
					<PinIcon className="size-5 rotate-45" aria-hidden />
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
			// Takes the focus when the post comes back to the board.
			tabIndex={-1}
			aria-busy={busy}
			initial={{ height: 0, opacity: 0 }}
			animate={{ height: 'auto', opacity: 1 }}
			exit={{ height: 0, opacity: 0 }}
			transition={{ duration: 0.24, ease: [0.3, 0, 0.1, 1] }}
			className="scroll-mt-24 overflow-hidden outline-none"
		>
			<SwipeRow
				right={actions.mainSwipe()}
				left={{
					icon: ChatIcon,
					label: t('swipe.reply'),
					onCommit: () => setThreadOpen(true),
				}}
			>
				<div
					className={cn(
						'relative px-5 py-2 transition-colors duration-500',
						highlighted && 'bg-brand-soft/50',
					)}
				>
					{surface}
					<div className="flex min-w-0 gap-3">
						<div className="flex shrink-0 flex-col items-center gap-1.5">
							<MemberAvatar name={author.name} size={40} />
							{lastReply && <span className="mb-1.5 w-0.5 flex-1 rounded-full bg-border" />}
						</div>
						<div className="@container flex min-w-0 flex-1 flex-col gap-1">
							<div className="flex min-w-0 flex-wrap items-start gap-2">
								<p className="flex min-w-0 flex-1 basis-20 flex-wrap items-baseline gap-x-2">
									<span className="min-w-0 text-body font-semibold [overflow-wrap:anywhere]">
										<AuthorName memberId={announcement.authorMemberId} name={author.name} />
									</span>
									<PostMeta announcement={announcement} />
								</p>
								<div className="-my-2.5 ml-auto">{controls}</div>
							</div>
							{body}
						</div>
					</div>
					{lastReply && <LastReply comment={lastReply} className="pt-1 pb-1" />}
				</div>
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
