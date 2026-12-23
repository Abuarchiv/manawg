'use client';
import { MoreHorizontal, Pencil, Trash2 } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { type CSSProperties, type ReactElement, useEffect, useRef, useState } from 'react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import {
	DropdownMenu,
	DropdownMenuContent,
	DropdownMenuItem,
	DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Spinner } from '@/components/ui/spinner';
import { Textarea } from '@/components/ui/textarea';
import { MemberAvatar, memberTint } from '@/components/wg/MemberAvatar';
import { formatTimeFull, relativeTimeMessage } from '@/core/utils/time';
import { COMMENT_MAX } from '@/features/announcements/constants';
import type { Locale } from '@/shared/i18n/locale';
import { useMessage } from '@/shared/i18n/message';
import { cn } from '@/shared/lib/cn';
import type { AnnouncementComment } from './announcement-types';
import { CommentDeleteDialog } from './CommentDeleteDialog';
import { withLinks } from './PostText';
import { useCommentDraft } from './use-comment-draft';

export function actionLabelSubject(value: string, fallback: string): string {
	const normalized = value.trim().replace(/\s+/g, ' ');
	return normalized.length > 48
		? `${normalized.slice(0, 47).replace(/[\s,;:.–-]+$/, '')}…`
		: normalized || fallback;
}

/** Bubble in the colour of the person, mixed as in the chat. */
const PERSON_BUBBLE =
	'bg-[color-mix(in_oklab,var(--member)_40%,#fff)] dark:bg-[color-mix(in_oklab,var(--member-ink)_60%,#2a2a28)]';

/** One reply as a bubble: own ones yellow on the right, everyone else's in their colour. */
export function CommentRow({
	comment,
	own,
	isAdmin,
	draftKey,
	onUpdate,
	onDelete,
}: {
	comment: AnnouncementComment;
	own: boolean;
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
			} else setError(true);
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
	return (
		<li
			className={cn('flex min-w-0 flex-col gap-1', own ? 'items-end' : 'items-start')}
			aria-busy={pending || sending}
		>
			<div
				className={cn(
					'flex max-w-full min-w-0 flex-wrap items-baseline gap-x-2 text-meta',
					!own && 'pl-11 @max-[14rem]:pl-0',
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
								className="@max-[14rem]:hidden"
							/>
						)}
						<p
							className={cn(
								'min-w-0 rounded-[1.25rem] px-4 py-2.5 text-body whitespace-pre-wrap [overflow-wrap:anywhere]',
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
				{(canEdit || canDelete) && (
					<DropdownMenu>
						<DropdownMenuTrigger
							render={<Button ref={menuButtonRef} variant="ghost" size="icon-xs" />}
							className={cn(
								'shrink-0 self-center text-muted-foreground',
								editing && 'invisible absolute',
							)}
							aria-label={t('comment.actionsAria', { subject: actionSubject })}
							disabled={pending}
						>
							<MoreHorizontal aria-hidden />
						</DropdownMenuTrigger>
						<DropdownMenuContent
							align="end"
							className="w-48 max-w-[calc(100vw-2rem)]"
							// Its button hides while editing, so the closing menu hands over to the editor.
							finalFocus={() => editorRef.current ?? true}
						>
							{canEdit && (
								<DropdownMenuItem
									onClick={startEditing}
									aria-label={t('comment.editAria', { subject: actionSubject })}
								>
									<Pencil aria-hidden /> {t('comment.edit')}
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
									<Trash2 aria-hidden /> {t('comment.remove')}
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
