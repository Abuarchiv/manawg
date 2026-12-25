'use client';
import { AnimatePresence } from 'motion/react';
import dynamic from 'next/dynamic';
import { useTranslations } from 'next-intl';
import { type ReactNode, useEffect } from 'react';
import { MotionFeatures } from '@/components/animate-ui/primitives/base/motion-features';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { PlusIcon } from '@/components/ui/icons';
import { useToast } from '@/components/ui/Toast';
import { LoadErrorBanner } from '@/components/wg/LoadErrorBanner';
import { MemberAvatar } from '@/components/wg/MemberAvatar';
import { ThumbAction } from '@/components/wg/ThumbAction';
import {
	ANNOUNCEMENT_REACTIONS,
	getAnnouncementHash,
} from '@/features/announcements/announcement-workflow';
import { AnnouncementCard } from '@/features/announcements/components/AnnouncementCard';
import { PINBOARD_HEADING_ID } from '@/features/announcements/components/AnnouncementDeleteDialog';
import { AnnouncementEmpty } from '@/features/announcements/components/AnnouncementEmpty';
import { AnnouncementSkeleton } from '@/features/announcements/components/AnnouncementSkeleton';
import type {
	Announcement,
	AnnouncementKind,
} from '@/features/announcements/components/announcement-types';
import { MyOpenAnnouncements } from '@/features/announcements/components/MyOpenAnnouncements';
import { QueuedPost, useQueuedPosts } from '@/features/announcements/components/QueuedPost';
import { useAnnouncementsPage } from '@/features/announcements/hooks/use-announcements-page';
import { useMessage } from '@/shared/i18n/message';
import { usePreload } from '@/shared/lib/use-preload';

const loadComposer = () =>
	import('@/features/announcements/components/AnnouncementComposer').then(
		(module) => module.AnnouncementComposer,
	);
const AnnouncementComposer = dynamic(loadComposer, { ssr: false });

/** A post the viewer took on needs no shortcut while it is among the first ones on the board. */
const POSTS_IN_VIEW = 3;

/** Something else that happened in the flat, between the posts at its own time. */
export interface BoardEntry {
	key: string;
	/** ISO time it stands at. */
	at: string;
	node: ReactNode;
}

/**
 * The posts of the flat with everything one can do with them. On the start page they stand between
 * the other news; the noticeboard shows them alone.
 */
export function Board({
	entries,
	action,
}: {
	/** Newest first. */
	entries?: readonly BoardEntry[];
	/** The round button of the page; it gets the way to open the form. */
	action?: (open: () => void, draft: ReactNode) => ReactNode;
}) {
	usePreload(loadComposer);
	const t = useTranslations('pinboard.page');
	const tCommon = useTranslations('common');
	const render = useMessage();
	const toast = useToast();
	const board = useAnnouncementsPage();
	const {
		wg,
		identity,
		isAdmin,
		items,
		openItems,
		myOpenItems,
		visibleOpenCount,
		showMoreOpen,
		showSkeleton,
		loadError,
		refreshing,
		load,
		newCount,
		applyPendingItems,
		notice,
		setNotice,
		highlightedId,
		scrollToAnnouncement,
		authorByMemberId,
		isPending,
		stableDelete,
		stableTogglePinned,
		stableResolve,
		stableEdit,
		stableToggleReaction,
		stableAddComment,
		stableUpdateComment,
		stableDeleteComment,
		composer,
	} = board;
	const queued = useQueuedPosts(wg.shareCode, identity.memberId);

	const unknownAuthor = { name: tCommon('unknownPerson'), color: null };
	const authorOf = (a: Announcement) => authorByMemberId.get(a.authorMemberId) ?? unknownAuthor;
	const isEmpty = openItems.length + queued.length === 0 && !entries?.length;
	const alone = entries === undefined;
	const myItemsBelow = myOpenItems.filter((item) => openItems.indexOf(item) >= POSTS_IN_VIEW);

	// The post is on the board already, marked as waiting. Saying so once is enough.
	const savedOffline = notice?.key === 'pinboard.notices.savedOffline';
	const newestQueuedId = queued[0]?.id;
	useEffect(() => {
		if (!savedOffline) return;
		toast.info(render({ key: 'pinboard.notices.savedOffline' }));
		setNotice(null);
		if (newestQueuedId) {
			document
				.getElementById(`announcement-${newestQueuedId}`)
				?.scrollIntoView({ block: 'center' });
		}
	}, [savedOffline, newestQueuedId, toast, render, setNotice]);

	function openComposer(kind?: AnnouncementKind): void {
		if (kind) composer.setKind(kind);
		composer.setOpen(true);
		setNotice(null);
	}

	function renderCard(a: Announcement): ReactNode {
		return (
			<AnnouncementCard
				key={`${identity.memberId}:${a.id}`}
				announcement={a}
				author={authorOf(a)}
				deletePending={isPending(a.id)}
				pinPending={isPending(`${a.id}:pin`)}
				statusPending={isPending(`${a.id}:status`)}
				pendingReactions={ANNOUNCEMENT_REACTIONS.filter((reaction) =>
					isPending(`${a.id}:reaction:${reaction}`),
				).join()}
				onDelete={stableDelete}
				onTogglePinned={stableTogglePinned}
				onResolve={stableResolve}
				onEdit={stableEdit}
				onToggleReaction={stableToggleReaction}
				onAddComment={stableAddComment}
				onUpdateComment={stableUpdateComment}
				onDeleteComment={stableDeleteComment}
				currentMemberId={identity.memberId}
				isAdmin={isAdmin}
				shareCode={wg.shareCode}
				highlighted={highlightedId === a.id}
			/>
		);
	}

	const shown = openItems.slice(0, visibleOpenCount);
	// The server puts pinned posts first and the newest right below them.
	const pinnedCount = shown.filter((item) => item.pinnedAt).length;

	const Heading = alone ? 'h1' : 'h2';
	const woven = [
		...shown.slice(pinnedCount).map((a) => ({ at: a.createdAt, node: renderCard(a) })),
		...(entries ?? []).map(({ key, at, node }) => ({
			at,
			node: <li key={key}>{node}</li>,
		})),
	].sort((a, b) => b.at.localeCompare(a.at));
	const draftDot = composer.hasDraft && (
		<span
			aria-hidden
			className="absolute top-0.5 right-0.5 size-3.5 rounded-full bg-brand ring-3 ring-background"
		/>
	);

	return (
		<div className="flex min-w-0 flex-col gap-4">
			<Heading id={PINBOARD_HEADING_ID} tabIndex={-1} className="sr-only">
				{t(alone ? 'title' : 'feedTitle')}
			</Heading>

			{newCount > 0 && (
				<Button
					type="button"
					size="sm"
					onClick={applyPendingItems}
					className="sticky top-[calc(env(safe-area-inset-top,0px)+var(--banner-stack-height,0px)+var(--app-header-height,3.625rem)+0.25rem)] z-10 self-center shadow-float"
					aria-live="polite"
				>
					{t('newPosts', { count: newCount })}
				</Button>
			)}
			{loadError && (
				<LoadErrorBanner
					message={loadError}
					onRetry={() => void load()}
					busy={refreshing}
					retryLabel={t('reload')}
				/>
			)}
			{notice && !savedOffline && (
				<Alert aria-live="polite">
					<AlertDescription>{render(notice)}</AlertDescription>
				</Alert>
			)}
			{(showSkeleton || !isEmpty || !alone) && (
				<button
					ref={alone ? undefined : composer.buttonRef}
					type="button"
					tabIndex={0}
					disabled={composer.submitting}
					onClick={() => openComposer()}
					className="flex min-w-0 items-center gap-3 rounded-full text-left outline-none focus-visible:ring-3 focus-visible:ring-ring motion-safe:transition-transform motion-safe:duration-150 motion-safe:active:scale-[0.98]"
				>
					<MemberAvatar name={identity.name} size={48} />
					<span className="flex min-h-11 min-w-0 flex-1 items-center rounded-full bg-secondary px-4 text-body text-muted-foreground">
						<span className="min-w-0 truncate">
							{composer.content.trim()
								? t('draft', { text: composer.content.trim() })
								: t('prompt')}
						</span>
					</span>
				</button>
			)}
			{alone && myItemsBelow.length > 0 && (
				<MyOpenAnnouncements
					items={myItemsBelow}
					authorName={(item) => authorOf(item).name}
					onSelect={(id) => {
						window.history.replaceState(window.history.state, '', getAnnouncementHash(id));
						scrollToAnnouncement(id);
					}}
				/>
			)}

			<AnnouncementComposer
				open={composer.open}
				finalFocusRef={composer.buttonRef}
				authorName={identity.name}
				submitting={composer.submitting}
				kind={composer.kind}
				onKindChange={composer.setKind}
				content={composer.content}
				onContentChange={composer.setContent}
				textareaRef={composer.textareaRef}
				imageUrl={composer.imageUrl}
				onImageUrlChange={composer.setImageUrl}
				appointment={composer.appointment}
				onAppointmentChange={composer.setAppointment}
				shareCode={wg.shareCode}
				error={composer.error}
				onClose={composer.close}
				onSubmit={composer.submit}
			/>

			{showSkeleton ? (
				<AnnouncementSkeleton />
			) : loadError && items.length === 0 && alone ? null : isEmpty ? (
				alone && (
					<AnnouncementEmpty
						thing={items.length === 0 ? 'mailbox' : 'coffee'}
						title={t(items.length === 0 ? 'emptyTitle' : 'nothingOpenTitle')}
						hint={t(items.length === 0 ? 'emptyHint' : 'nothingOpenHint')}
						onStart={openComposer}
					/>
				)
			) : (
				<>
					<ul className="-mx-5 -mt-1 flex flex-col" aria-label={t('listAria')}>
						<MotionFeatures>
							{/* Done posts collapse, so the eye can follow the rest moving up. */}
							<AnimatePresence initial={false}>
								{shown.slice(0, pinnedCount).map(renderCard)}
								{queued.map((post) => (
									<QueuedPost key={post.id} post={post} name={identity.name} />
								))}
								{woven.map(({ node }) => node)}
							</AnimatePresence>
						</MotionFeatures>
					</ul>
					{visibleOpenCount < openItems.length && (
						<Button variant="secondary" onClick={showMoreOpen}>
							{t('showMore', { count: String(openItems.length - visibleOpenCount) })}
						</Button>
					)}
				</>
			)}
			{action ? (
				action(openComposer, draftDot)
			) : (
				<ThumbAction>
					<Button
						ref={composer.buttonRef}
						type="button"
						disabled={composer.submitting}
						onClick={() => openComposer()}
					>
						<PlusIcon data-icon="inline-start" aria-hidden />
						{composer.hasDraft ? t('continueDraft') : t('addPost')}
						{draftDot}
					</Button>
				</ThumbAction>
			)}
		</div>
	);
}
