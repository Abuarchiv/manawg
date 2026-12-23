'use client';
import { useLocale, useTranslations } from 'next-intl';
import { type ReactElement, useEffect, useRef, useState } from 'react';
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
import { MemberAvatar } from '@/components/wg/MemberAvatar';
import { formatTimeFull, relativeTimeMessage } from '@/core/utils/time';
import { COMMENT_MAX } from '@/features/announcements/constants';
import type { Locale } from '@/shared/i18n/locale';
import { useMessage } from '@/shared/i18n/message';
import { cn } from '@/shared/lib/cn';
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

/** One reply as in a comment list: face, name and time, the words below, the same for everybody. */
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
	const actionSubject = actionLabelSubject(comment.content, t('subject.emptyReply'));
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
	return (
		<li
			className={cn('flex min-w-0 gap-3', continues ? 'mt-1' : 'mt-4 first:mt-0')}
			aria-busy={pending || sending}
		>
			<MemberAvatar
				name={authorName}
				size={32}
				className={cn('mt-0.5 @max-[14rem]:hidden', continues && 'invisible h-0!')}
			/>
			<div className="min-w-0 flex-1">
				<div
					className={cn(
						'flex min-w-0 flex-wrap items-baseline gap-x-2 text-sm',
						continues && !sending && 'sr-only',
					)}
				>
					<span className="min-w-0 font-semibold [overflow-wrap:anywhere]">{authorName}</span>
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
				{editing ? (
					<div className="mt-1 flex min-w-0 flex-col gap-2">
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
					<p
						className={cn(
							'text-body whitespace-pre-wrap [overflow-wrap:anywhere]',
							sending && 'opacity-60',
						)}
					>
						{withLinks(comment.content)}
					</p>
				)}
			</div>
			{!sending && (
				<DropdownMenu>
					<DropdownMenuTrigger
						render={<Button ref={menuButtonRef} variant="ghost" size="icon-xs" />}
						className={cn('shrink-0 text-muted-foreground', editing && 'invisible absolute')}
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
