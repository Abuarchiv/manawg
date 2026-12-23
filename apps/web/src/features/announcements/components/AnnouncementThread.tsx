'use client';

import { useTranslations } from 'next-intl';
import {
	type ReactNode,
	type RefObject,
	useCallback,
	useLayoutEffect,
	useRef,
	useState,
} from 'react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Drawer, DrawerContent } from '@/components/ui/drawer';
import { SendIcon } from '@/components/ui/icons';
import { InputGroup, InputGroupTextarea } from '@/components/ui/input-group';
import { Spinner } from '@/components/ui/spinner';
import { MemberAvatar } from '@/components/wg/MemberAvatar';
import { SheetBar } from '@/components/wg/SheetBar';
import { useWg } from '@/components/wg/WgContextProvider';
import { useOnlineStatus } from '@/core/hooks/use-online-status';
import type { Appointment } from '@/features/announcements/appointment';
import { COMMENT_MAX } from '@/features/announcements/constants';
import { cn } from '@/shared/lib/cn';
import { useKeyboardOpen } from '@/shared/lib/use-keyboard-open';
import { type PostMain, PostMainActions } from './AnnouncementActions';
import type { Announcement, AnnouncementComment } from './announcement-types';
import { CommentRow } from './CommentRow';
import { ThreadPost, ThreadPostSummary } from './ThreadPost';
import type { useCommentDraft } from './use-comment-draft';

/** Replies of one person within this time read as one turn. */
const SAME_TURN_MS = 10 * 60 * 1000;
/** One tap puts it into the reply, as above a comment field. */
const EMOJIS = ['❤️', '🙌', '🔥', '👏', '😂', '😍', '😮', '😢'];
/** Scrolled up further than this, the way back to the newest reply gets a button. */
const AWAY_PX = 160;

function distanceToEnd({ scrollHeight, clientHeight, scrollTop }: Element) {
	return scrollHeight - clientHeight - scrollTop;
}

interface ConversationProps {
	announcement: Announcement;
	bodyText: string;
	appointment: Appointment | null;
	authorName: string;
	actionSubject: string;
	currentMemberId: string;
	isAdmin: boolean;
	draftKey: string;
	/** Lives outside the sheet, so an unsent reply survives closing it. */
	replyDraft: ReturnType<typeof useCommentDraft>;
	/** Who takes care of it, as on the board. */
	takers: ReactNode;
	main: PostMain;
	onAddComment: (content: string) => Promise<boolean>;
	onUpdateComment: (commentId: string, content: string) => Promise<boolean>;
	onDeleteComment: (commentId: string) => Promise<boolean>;
}

/** The replies to one post as a small conversation: post on top, comments, input at the bottom. */
export function AnnouncementThread({
	open,
	onOpenChange,
	...conversation
}: ConversationProps & { open: boolean; onOpenChange: (open: boolean) => void }) {
	const t = useTranslations('pinboard.thread');
	const replyRef = useRef<HTMLTextAreaElement>(null);
	const { resolve } = conversation.main;
	return (
		<Drawer open={open} onOpenChange={onOpenChange}>
			{/* Without replies there is nothing to read first, so writing starts right away. */}
			<DrawerContent initialFocus={conversation.announcement.comments.length > 0 ? true : replyRef}>
				<SheetBar title={t('title')} />
				<Conversation
					{...conversation}
					main={{
						...conversation.main,
						// The post leaves the board and would take the open sheet with it.
						resolve: resolve && {
							...resolve,
							onResolve: () => {
								onOpenChange(false);
								resolve.onResolve();
							},
						},
					}}
					replyRef={replyRef}
				/>
			</DrawerContent>
		</Drawer>
	);
}

function continuesTurn(comment: AnnouncementComment, before: AnnouncementComment | undefined) {
	return (
		before?.memberId === comment.memberId &&
		Date.parse(comment.createdAt) - Date.parse(before.createdAt) < SAME_TURN_MS
	);
}

function Conversation({
	announcement,
	bodyText,
	appointment,
	authorName,
	actionSubject,
	currentMemberId,
	isAdmin,
	draftKey,
	replyDraft,
	replyRef,
	takers,
	main,
	onAddComment,
	onUpdateComment,
	onDeleteComment,
}: ConversationProps & { replyRef: RefObject<HTMLTextAreaElement | null> }) {
	const t = useTranslations('pinboard');
	const online = useOnlineStatus();
	const { identity } = useWg();
	const keyboardOpen = useKeyboardOpen();
	const [pending, setPending] = useState(false);
	const [failed, setFailed] = useState(false);
	const pendingRef = useRef(false);
	const conversationRef = useRef<HTMLDivElement>(null);
	const errorId = `announcement-comment-error-${announcement.id}`;
	const { comments } = announcement;
	const [startsEmpty] = useState(comments.length === 0);
	// Where people talk already, the talk comes first and the post waits as a short head above it.
	const [expanded, setExpanded] = useState(startsEmpty);

	const [away, setAway] = useState(false);
	// A post without replies is read from its top.
	const followsRef = useRef(!startsEmpty);
	/** With large text the whole sheet scrolls instead of the conversation in it. */
	const scrollTo = useCallback((edge: 'start' | 'end') => {
		const conversation = conversationRef.current;
		for (const element of [conversation, conversation?.parentElement])
			if (element) element.scrollTop = edge === 'end' ? element.scrollHeight : 0;
	}, []);
	// The newest reply stays in view: on opening, when one arrives, and when the keyboard comes up.
	useLayoutEffect(() => {
		const conversation = conversationRef.current;
		if (!conversation) return;
		const follow = () => {
			if (followsRef.current) scrollTo('end');
			else setAway(distanceToEnd(conversation) > AWAY_PX);
		};
		follow();
		const observer = new ResizeObserver(follow);
		observer.observe(conversation);
		for (const part of conversation.children) observer.observe(part);
		return () => observer.disconnect();
	}, [scrollTo]);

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
		followsRef.current = true;
		scrollTo('end');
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

	const post = { announcement, bodyText, authorName, actionSubject };
	const state = (takers || Object.values(main).some(Boolean)) && (
		<div className="flex min-w-0 flex-col gap-2">
			{takers}
			<PostMainActions {...main} actionSubject={actionSubject} className="empty:hidden" />
		</div>
	);
	return (
		<div
			id={`announcement-comments-${announcement.id}`}
			className="@container flex min-h-0 flex-1 flex-col"
		>
			<div
				className="flex min-h-0 flex-1 flex-col @max-[14rem]:overflow-y-auto"
				onScrollCapture={(event) => {
					const element = event.target as HTMLElement;
					if (element instanceof HTMLTextAreaElement) return;
					followsRef.current = distanceToEnd(element) < 24;
					setAway(distanceToEnd(element) > AWAY_PX);
				}}
			>
				{!expanded && (
					// The keyboard leaves little room, and whoever writes has read what it is about.
					<div className={keyboardOpen ? 'hidden' : 'shrink-0 px-5 pb-3'}>
						<ThreadPostSummary
							{...post}
							onExpand={() => {
								followsRef.current = false;
								setExpanded(true);
								requestAnimationFrame(() => scrollTo('start'));
							}}
						/>
						{state && <div className="mt-2.5">{state}</div>}
					</div>
				)}
				<div
					ref={conversationRef}
					tabIndex={-1}
					className="flex min-h-0 flex-1 flex-col gap-5 overflow-x-hidden overflow-y-auto px-5 pt-1 pb-5 outline-none @max-[14rem]:flex-none @max-[14rem]:overflow-visible"
				>
					{expanded && (
						<div className="flex flex-col gap-3">
							<ThreadPost {...post} appointment={appointment} />
							{state}
						</div>
					)}
					<ul className="flex flex-col pt-3 empty:hidden">
						{comments.map((comment, index) => (
							<CommentRow
								key={comment.id}
								comment={comment}
								own={comment.memberId === currentMemberId}
								continues={continuesTurn(comment, comments[index - 1])}
								isAdmin={isAdmin}
								draftKey={`${draftKey}:edit:${comment.id}`}
								onUpdate={(text) => onUpdateComment(comment.id, text)}
								onDelete={() => remove(comment.id)}
							/>
						))}
					</ul>
				</div>
				<div className="relative flex shrink-0 flex-col gap-2 border-t border-border px-4 pt-1.5 pb-3">
					{away && comments.length > 0 && (
						<Button
							variant="secondary"
							size="sm"
							onClick={() => {
								followsRef.current = true;
								scrollTo('end');
							}}
							className="absolute -top-2 left-1/2 -translate-x-1/2 -translate-y-full text-sm shadow-float motion-safe:animate-in motion-safe:fade-in-0 @max-[14rem]:hidden"
						>
							{t('thread.newest')}
						</Button>
					)}
					{failed && (
						<Alert id={errorId} variant="destructive">
							<AlertDescription>{t('footer.replyFailed')}</AlertDescription>
						</Alert>
					)}
					{online && (
						<fieldset
							aria-label={t('thread.emojis')}
							className="flex justify-between @max-[14rem]:hidden"
						>
							{EMOJIS.map((emoji) => (
								<Button
									key={emoji}
									variant="ghost"
									disabled={pending || replyDraft.draft.length + emoji.length > COMMENT_MAX}
									// Keeps the focus, and with it the keyboard, in the field.
									onMouseDown={(event) => event.preventDefault()}
									onClick={() => {
										replyDraft.change(replyDraft.draft + emoji);
										setFailed(false);
									}}
									className="h-[40px] min-h-0 min-w-0 flex-1 p-0 text-[24px] leading-none after:hidden"
								>
									{emoji}
								</Button>
							))}
						</fieldset>
					)}
					<div className="flex min-w-0 items-end gap-2.5">
						<MemberAvatar name={identity.name} size={32} className="mb-1.5 @max-[14rem]:hidden" />
						<InputGroup className="min-w-0 flex-1 items-end rounded-[1.375rem] bg-transparent has-[[data-slot=input-group-control]:focus-visible]:border-foreground/40 has-[[data-slot=input-group-control]:focus-visible]:ring-0">
							<InputGroupTextarea
								ref={replyRef}
								value={replyDraft.draft}
								onChange={(event) => {
									replyDraft.change(event.target.value);
									setFailed(false);
								}}
								readOnly={pending}
								aria-busy={pending}
								aria-invalid={failed}
								aria-describedby={failed ? errorId : undefined}
								maxLength={COMMENT_MAX}
								rows={1}
								aria-label={t('footer.replyAria', { subject: actionSubject })}
								placeholder={t(online ? 'footer.replyPlaceholder' : 'footer.replyOffline')}
								className={cn(
									'max-h-40 min-h-[42px] min-w-0 py-2.5 leading-[1.375rem] read-only:opacity-60',
									// The field grows with its text, but not everywhere with the longer placeholder.
									!online && '@max-[14rem]:min-h-19',
								)}
							/>
						</InputGroup>
						{(replyDraft.draft.trim() || pending) && (
							<Button
								size="icon"
								className="size-[44px] shrink-0 bg-yellow text-on-yellow hover:bg-yellow active:bg-yellow motion-safe:animate-in motion-safe:fade-in-0 motion-safe:zoom-in-50 motion-safe:[animation-duration:180ms]"
								disabled={pending || !online}
								aria-label={t('footer.send')}
								onClick={() => void submit()}
							>
								{pending ? (
									<Spinner aria-hidden />
								) : (
									<SendIcon className="size-[22px]" aria-hidden />
								)}
							</Button>
						)}
					</div>
				</div>
			</div>
		</div>
	);
}
