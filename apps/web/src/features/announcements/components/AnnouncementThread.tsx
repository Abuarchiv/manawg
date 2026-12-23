'use client';

import { useTranslations } from 'next-intl';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Drawer, DrawerContent } from '@/components/ui/drawer';
import { InputGroup, InputGroupTextarea } from '@/components/ui/input-group';
import { Spinner } from '@/components/ui/spinner';
import { ThingPhoto } from '@/components/ui/thing';
import { SheetBar } from '@/components/wg/SheetBar';
import { COMMENT_MAX } from '@/features/announcements/constants';
import { cn } from '@/shared/lib/cn';
import { flyPhoto } from '@/shared/lib/photo-flight';
import { postThing } from '@/shared/things/post-thing';
import { type PostMain, PostMainActions } from './AnnouncementActions';
import type { Announcement } from './announcement-types';
import { CommentRow } from './CommentRow';
import { PostAuthor } from './PostAuthor';
import { PostImage } from './PostImage';
import { PostTakers } from './PostTakers';
import { PostText } from './PostText';
import type { useCommentDraft } from './use-comment-draft';

interface AnnouncementThreadProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	announcement: Announcement;
	authorName: string;
	actionSubject: string;
	currentMemberId: string;
	isAdmin: boolean;
	draftKey: string;
	/** Lives outside the sheet, so an unsent reply survives closing it. */
	replyDraft: ReturnType<typeof useCommentDraft>;
	/** The main action of the post, the same as on the board. */
	main: PostMain;
	onAddComment: (content: string) => Promise<boolean>;
	onUpdateComment: (commentId: string, content: string) => Promise<boolean>;
	onDeleteComment: (commentId: string) => Promise<boolean>;
}

/** The replies to one post as a small conversation: post on top, bubbles, input at the bottom. */
export function AnnouncementThread({
	open,
	onOpenChange,
	announcement,
	authorName,
	actionSubject,
	currentMemberId,
	isAdmin,
	draftKey,
	replyDraft,
	main,
	onAddComment,
	onUpdateComment,
	onDeleteComment,
}: AnnouncementThreadProps) {
	const t = useTranslations('pinboard');
	const [pending, setPending] = useState(false);
	const [failed, setFailed] = useState(false);
	const pendingRef = useRef(false);
	const replyRef = useRef<HTMLTextAreaElement>(null);
	const listRef = useRef<HTMLUListElement>(null);
	const conversationRef = useRef<HTMLDivElement>(null);
	const errorId = `announcement-comment-error-${announcement.id}`;
	const count = announcement.comments.length;
	const bodyText = announcement.content.trim();
	const thing = announcement.imageUrl ? undefined : postThing(bodyText);
	const hasMain = Object.values(main).some(Boolean);
	// The photo of the row grows into the one of the sheet.
	const fly = useCallback(
		(frame: HTMLSpanElement | null) =>
			flyPhoto(
				document.getElementById(`announcement-${announcement.id}`)?.querySelector('img'),
				frame?.querySelector('img'),
			),
		[announcement.id],
	);

	// A reply just sent (or arriving while the sheet is open) comes into view above the input.
	const shownCountRef = useRef(count);
	useEffect(() => {
		if (open && count > shownCountRef.current) {
			listRef.current?.lastElementChild?.scrollIntoView({ block: 'nearest' });
		}
		shownCountRef.current = count;
	}, [open, count]);

	async function remove(commentId: string): Promise<boolean> {
		const removed = await onDeleteComment(commentId);
		// The reply took its menu button with it; the conversation keeps the focus in the sheet.
		if (removed) conversationRef.current?.focus({ preventScroll: true });
		return removed;
	}

	async function submit() {
		const text = replyDraft.draft.trim();
		if (!text || pendingRef.current) return;
		pendingRef.current = true;
		setPending(true);
		setFailed(false);
		try {
			if (await onAddComment(text)) replyDraft.clear();
			else setFailed(true);
		} finally {
			pendingRef.current = false;
			setPending(false);
			// The disabled send button takes focus with it: return focus to the field so the next text can be typed right away.
			if (!document.activeElement?.closest('button, textarea')) {
				replyRef.current?.focus({ preventScroll: true });
			}
		}
	}

	return (
		<Drawer open={open} onOpenChange={onOpenChange}>
			{/* Without replies there is nothing to read first, so writing starts right away. */}
			<DrawerContent initialFocus={count > 0 ? true : replyRef}>
				<SheetBar title={t('thread.title')} />
				<div
					id={`announcement-comments-${announcement.id}`}
					className="flex min-h-0 flex-1 flex-col"
				>
					<div
						ref={conversationRef}
						tabIndex={-1}
						className="@container flex min-h-0 flex-1 flex-col gap-6 overflow-x-hidden overflow-y-auto px-5 pt-1 pb-5 outline-none"
					>
						<div className="flex flex-col gap-3">
							{/* The photo hangs beside the name and the first lines; a longer text runs around it. */}
							<div className="flow-root">
								{thing && (
									<span
										ref={fly}
										className="float-right -mt-1 -mr-1 ml-3 flex h-30 max-w-[40%] items-center justify-center @max-[12rem]:hidden"
									>
										<ThingPhoto
											thing={thing}
											box={124}
											style={{ width: 'auto', height: 'auto' }}
											className="thing-shadow max-h-full max-w-full"
										/>
									</span>
								)}
								<PostAuthor announcement={announcement} name={authorName} />
								{bodyText && (
									<PostText
										id={`announcement-thread-body-${announcement.id}`}
										text={bodyText}
										actionSubject={actionSubject}
										// The replies are what the sheet was opened for.
										shortened={count > 0 ? 'line-clamp-5' : undefined}
										className={cn(
											'mt-3',
											bodyText.length > 160 ? 'text-base' : 'text-lg leading-snug font-semibold',
										)}
									/>
								)}
							</div>
							{announcement.imageUrl && (
								<PostImage
									url={announcement.imageUrl}
									actionSubject={actionSubject}
									className="max-h-56"
								/>
							)}
							{(announcement.takers.length > 0 || hasMain) && (
								<div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2">
									<PostTakers takers={announcement.takers} currentMemberId={currentMemberId} />
									{hasMain && (
										<PostMainActions
											{...main}
											// The post leaves the board and would take the open sheet with it.
											resolve={
												main.resolve && {
													...main.resolve,
													onResolve: () => {
														onOpenChange(false);
														main.resolve?.onResolve();
													},
												}
											}
											actionSubject={actionSubject}
										/>
									)}
								</div>
							)}
						</div>
						{count > 0 && (
							<ul
								ref={listRef}
								className="@container flex flex-col gap-4 border-t border-border pt-5"
							>
								{announcement.comments.map((comment) => (
									<CommentRow
										key={comment.id}
										comment={comment}
										own={comment.memberId === currentMemberId}
										isAdmin={isAdmin}
										draftKey={`${draftKey}:edit:${comment.id}`}
										onUpdate={(text) => onUpdateComment(comment.id, text)}
										onDelete={() => remove(comment.id)}
									/>
								))}
							</ul>
						)}
					</div>
					<div className="flex shrink-0 flex-col gap-2 px-3 pb-3">
						{failed && (
							<Alert id={errorId} variant="destructive">
								<AlertDescription>{t('footer.replyFailed')}</AlertDescription>
							</Alert>
						)}
						<InputGroup className="flex-wrap items-end justify-end rounded-[1.625rem] border-transparent bg-secondary has-[[data-slot=input-group-control]:focus-visible]:ring-0">
							<InputGroupTextarea
								ref={replyRef}
								value={replyDraft.draft}
								onChange={(event) => replyDraft.change(event.target.value)}
								readOnly={pending}
								aria-busy={pending}
								aria-invalid={failed}
								aria-describedby={failed ? errorId : undefined}
								maxLength={COMMENT_MAX}
								rows={1}
								aria-label={t('footer.replyAria', { subject: actionSubject })}
								placeholder={t('footer.replyPlaceholder')}
								className="max-h-40 min-h-13 min-w-0 basis-40 py-3.5 leading-[1.4375rem] read-only:opacity-60"
							/>
							<Button
								className="m-1.5 shrink-0 disabled:bg-transparent"
								disabled={pending || !replyDraft.draft.trim()}
								onClick={() => void submit()}
							>
								{pending && <Spinner data-icon="inline-start" aria-hidden />}
								{t('footer.send')}
							</Button>
						</InputGroup>
					</div>
				</div>
			</DrawerContent>
		</Drawer>
	);
}
