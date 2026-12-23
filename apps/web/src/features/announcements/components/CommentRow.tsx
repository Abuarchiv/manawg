'use client';
import { useLocale, useTranslations } from 'next-intl';
import {
	type CSSProperties,
	type MouseEvent,
	type PointerEvent,
	type ReactElement,
	useEffect,
	useRef,
	useState,
} from 'react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { CopyIcon, MoreIcon, PencilIcon, TrashIcon } from '@/components/ui/icons';
import { Spinner } from '@/components/ui/spinner';
import { Textarea } from '@/components/ui/textarea';
import { MemberAvatar, memberTint } from '@/components/wg/MemberAvatar';
import { formatTimeFull, relativeTimeMessage } from '@/core/utils/time';
import { COMMENT_MAX } from '@/features/announcements/constants';
import type { Locale } from '@/shared/i18n/locale';
import { useMessage } from '@/shared/i18n/message';
import { cn } from '@/shared/lib/cn';
import { haptic } from '@/shared/lib/haptics';
import type { AnnouncementComment } from './announcement-types';
import { CommentDeleteDialog } from './CommentDeleteDialog';
import { withLinks } from './PostText';
import { useCommentDraft } from './use-comment-draft';
import { useCopyText } from './use-copy-text';

export function actionLabelSubject(value: string, fallback: string): string {
	const normalized = value.trim().replace(/\s+/g, ' ');
	return normalized.length > 48
		? `${normalized.slice(0, 47).replace(/[\s,;:.–-]+$/, '')}…`
		: normalized || fallback;
}

const LONG_PRESS_MS = 400;
const MOVE_SLOP_PX = 8;
/** Lifting the finger after holding still ends in a click. */
const RELEASE_MS = 400;

/** Bubble in the colour of the person, mixed as in the chat. */
const PERSON_BUBBLE =
	'bg-[color-mix(in_oklab,var(--member)_40%,#fff)] dark:bg-[color-mix(in_oklab,var(--member-ink)_60%,#2a2a28)]';

/** One reply as a bubble: own ones yellow on the right, everyone else's in their colour. */
export function CommentRow({
	comment,
	own,
	continues,
	isAdmin,
	draftKey,
	onUpdate,
	onDelete,
}: {
	comment: AnnouncementComment;
	own: boolean;
	/** Said right after the reply above by the same person, so name and time stay away. */
	continues: boolean;
	/** Admins of the flat may remove any reply, only the author edits one. */
	isAdmin: boolean;
	draftKey: string;
	onUpdate: (content: string) => Promise<boolean>;
	onDelete: () => Promise<boolean>;
}): ReactElement {
	const t = useTranslations('pinboard');
	const tCommon = useTranslations('common');
	const render = useMessage();
	const locale = useLocale() as Locale;
	const sending = comment.id.startsWith('temp-');
	const canEdit = own && !sending;
	const canDelete = (own || isAdmin) && !sending;
	const authorName = comment.authorName || tCommon('unknownPerson');
	const [editing, setEditing] = useState(false);
	const draft = useCommentDraft(draftKey, comment.content);
	const editorRef = useRef<HTMLTextAreaElement>(null);
	const menuButtonRef = useRef<HTMLButtonElement>(null);
	const focusMenuButtonRef = useRef(false);
	const [pending, setPending] = useState(false);
	const [error, setError] = useState(false);
	const [confirmOpen, setConfirmOpen] = useState(false);
	const pendingRef = useRef(false);
	const copy = useCopyText();
	const [menuOpen, setMenuOpen] = useState(false);
	/** Tapped: its menu button shows. */
	const [active, setActive] = useState(false);
	const pressRef = useRef<{ timer: number; x: number; y: number } | null>(null);
	/** Until then a tap belongs to the hold that opened the menu. */
	const heldUntilRef = useRef(0);
	const isHeld = () => performance.now() < heldUntilRef.current;
	useEffect(() => () => window.clearTimeout(pressRef.current?.timer), []);
	const actionSubject = actionLabelSubject(comment.content, t('subject.emptyReply'));
	const tint = memberTint(comment.authorName || '?');
	useEffect(() => {
		if (draft.restored && canEdit) setEditing(true);
	}, [draft.restored, canEdit]);
	// After save/cancel the editor is gone: return focus to the menu button.
	useEffect(() => {
		if (editing || pending || !focusMenuButtonRef.current) return;
		focusMenuButtonRef.current = false;
		menuButtonRef.current?.focus();
	}, [editing, pending]);
	async function save() {
		if (!draft.draft.trim() || pendingRef.current) return;
		pendingRef.current = true;
		setPending(true);
		setError(false);
		try {
			if (await onUpdate(draft.draft.trim())) {
				draft.clear();
				focusMenuButtonRef.current = true;
				setEditing(false);
			} else {
				setError(true);
				// The save button was locked meanwhile and has lost the focus.
				editorRef.current?.focus({ preventScroll: true });
			}
		} finally {
			pendingRef.current = false;
			setPending(false);
		}
	}
	async function remove() {
		if (pendingRef.current) return;
		pendingRef.current = true;
		setPending(true);
		setError(false);
		try {
			if (!(await onDelete())) setError(true);
			else {
				draft.clear();
				setConfirmOpen(false);
			}
		} finally {
			pendingRef.current = false;
			setPending(false);
		}
	}
	function startEditing() {
		if (!draft.restored) draft.change(comment.content);
		setEditing(true);
	}
	function release() {
		window.clearTimeout(pressRef.current?.timer);
		if (isHeld()) heldUntilRef.current = performance.now() + RELEASE_MS;
	}
	/** Holding a bubble opens its menu, as in the chat; the pointer must rest meanwhile. */
	const press = {
		onPointerDown(event: PointerEvent) {
			if (event.pointerType === 'mouse' || !event.isPrimary || sending) return;
			const timer = window.setTimeout(() => {
				heldUntilRef.current = Number.POSITIVE_INFINITY;
				haptic('medium');
				setMenuOpen(true);
			}, LONG_PRESS_MS);
			pressRef.current = { timer, x: event.clientX, y: event.clientY };
		},
		onPointerMove(event: PointerEvent) {
			const start = pressRef.current;
			if (start && Math.hypot(event.clientX - start.x, event.clientY - start.y) > MOVE_SLOP_PX)
				window.clearTimeout(start.timer);
		},
		// Lifting the finger would otherwise take the focus out of the open menu.
		onMouseDown: (event: MouseEvent) => isHeld() && event.preventDefault(),
		onPointerUp: release,
		onPointerCancel: release,
	};
	return (
		<li
			className={cn(
				'group/reply flex min-w-0 flex-col gap-1',
				own ? 'items-end' : 'items-start',
				continues ? 'mt-1' : 'mt-4 first:mt-0',
			)}
			aria-busy={pending || sending}
		>
			<div
				className={cn(
					'flex max-w-full min-w-0 flex-wrap items-baseline gap-x-2 text-meta',
					!own && 'pl-11 @max-[14rem]:pl-0',
					continues && !sending && 'sr-only',
				)}
			>
				{!own && (
					<span className="min-w-0 font-semibold [overflow-wrap:anywhere]">{authorName}</span>
				)}
				{own && <span className="sr-only">{authorName}</span>}
				{sending ? (
					<output className="inline-flex items-center gap-1.5 text-muted-foreground">
						<Spinner className="size-3" /> {t('comment.sending')}
					</output>
				) : (
					<time
						dateTime={comment.createdAt}
						title={formatTimeFull(comment.createdAt, locale)}
						className="text-muted-foreground"
					>
						{render(relativeTimeMessage(comment.createdAt, Date.now(), locale))}
					</time>
				)}
			</div>
			<div
				className={cn(
					// With large text the menu moves below the words, and they get the whole line.
					'flex max-w-full min-w-0 items-end gap-2 @max-[14rem]:flex-wrap',
					own && 'flex-row-reverse',
					own && !editing && 'pl-6 @max-[14rem]:pl-0',
					editing && 'w-full',
				)}
			>
				{editing ? (
					<div className="flex w-full min-w-0 flex-col gap-2">
						<Textarea
							ref={editorRef}
							value={draft.draft}
							onChange={(event) => draft.change(event.target.value)}
							readOnly={pending}
							aria-busy={pending}
							maxLength={COMMENT_MAX}
							rows={2}
							aria-label={t('comment.editorAria')}
							aria-invalid={error}
							aria-describedby={error ? `comment-edit-error-${comment.id}` : undefined}
							className="min-h-18 rounded-xl border-transparent bg-secondary read-only:opacity-60"
						/>
						{error && (
							<Alert id={`comment-edit-error-${comment.id}`} variant="destructive">
								<AlertDescription>{t('comment.saveFailed')}</AlertDescription>
							</Alert>
						)}
						<div className="flex flex-wrap justify-end gap-2">
							<Button
								variant="ghost"
								disabled={pending}
								onClick={() => {
									// Drop the draft so the next edit starts from the current comment text.
									draft.clear();
									setError(false);
									focusMenuButtonRef.current = true;
									setEditing(false);
								}}
							>
								{t('comment.cancel')}
							</Button>
							<Button
								disabled={pending || !draft.draft.trim()}
								onClick={() => void save()}
								aria-label={t('comment.saveAria', { subject: actionSubject })}
							>
								{pending && <Spinner data-icon="inline-start" aria-hidden />}
								{pending ? t('comment.saving') : t('comment.save')}
							</Button>
						</div>
					</div>
				) : (
					<>
						{!own && (
							<MemberAvatar
								name={comment.authorName || '?'}
								size={36}
								className={cn('@max-[14rem]:hidden', continues && 'invisible h-0!')}
							/>
						)}
						{/* biome-ignore lint/a11y/useKeyWithClickEvents: a shortcut for fingers, the button beside it does the same */}
						<p
							{...press}
							onClick={() => {
								if (!isHeld()) setActive((value) => !value);
							}}
							onContextMenu={(event) => {
								event.preventDefault();
								if (!sending) setMenuOpen(true);
							}}
							className={cn(
								// No text selection or callout: holding the bubble opens its menu.
								'min-w-0 rounded-[1.25rem] px-4 py-2.5 text-body whitespace-pre-wrap select-none [-webkit-touch-callout:none] [overflow-wrap:anywhere]',
								own ? 'rounded-br-sm bg-yellow text-on-yellow' : cn('rounded-bl-sm', PERSON_BUBBLE),
								sending && 'opacity-60',
							)}
							style={
								{ '--member': tint.backgroundColor, '--member-ink': tint.color } as CSSProperties
							}
						>
							{withLinks(comment.content)}
						</p>
					</>
				)}
				{!sending && (
					<DropdownMenu
						open={menuOpen}
						onOpenChange={(open, { reason }) => {
							// For the menu the finger that opened it lifts somewhere outside.
							if (reason === 'outside-press' && isHeld()) return;
							setMenuOpen(open);
						}}
					>
						<DropdownMenuTrigger
							render={<Button ref={menuButtonRef} variant="ghost" size="icon-xs" />}
							className={cn(
								'shrink-0 self-center text-muted-foreground transition-opacity duration-150 focus-visible:opacity-100 aria-expanded:opacity-100 [@media(hover:hover)]:group-hover/reply:opacity-100',
								// On a line of its own it only takes the room while it shows.
								!active && 'opacity-0 @max-[14rem]:not-focus-visible:not-aria-expanded:sr-only',
								editing && 'invisible absolute',
							)}
							aria-label={t('comment.actionsAria', { subject: actionSubject })}
							disabled={pending}
						>
							<MoreIcon aria-hidden />
						</DropdownMenuTrigger>
						<DropdownMenuContent
							align="end"
							className="w-52 max-w-[calc(100vw-0.5rem)] hyphens-auto [overflow-wrap:anywhere]"
							// Its button hides while editing, so the closing menu hands over to the editor.
							finalFocus={() => editorRef.current ?? true}
						>
							<DropdownMenuItem
								onClick={() => void copy(comment.content)}
								aria-label={t('card.copyAria', { subject: actionSubject })}
							>
								<CopyIcon aria-hidden /> {t('card.copy')}
							</DropdownMenuItem>
							{canEdit && (
								<DropdownMenuItem
									onClick={startEditing}
									aria-label={t('comment.editAria', { subject: actionSubject })}
								>
									<PencilIcon aria-hidden /> {t('comment.edit')}
								</DropdownMenuItem>
							)}
							{canDelete && (
								<DropdownMenuItem
									variant="destructive"
									onClick={() => {
										setError(false);
										setConfirmOpen(true);
									}}
									aria-label={t('comment.removeAria', { subject: actionSubject })}
								>
									<TrashIcon aria-hidden /> {t('comment.remove')}
								</DropdownMenuItem>
							)}
						</DropdownMenuContent>
					</DropdownMenu>
				)}
			</div>
			<CommentDeleteDialog
				open={confirmOpen}
				onOpenChange={(open) => {
					// pendingRef locks synchronously: the built-in close runs before the next render.
					if (pendingRef.current || pending) return;
					setConfirmOpen(open);
					if (!open) setError(false);
				}}
				own={own}
				authorName={authorName}
				actionSubject={actionSubject}
				pending={pending}
				failed={error}
				onDelete={() => void remove()}
			/>
		</li>
	);
}
