'use client';

import { useTranslations } from 'next-intl';
import type { ReactElement } from 'react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
	AlertDialog,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import type { NextAssignee } from '@/features/chores/chore-completion';
import type { ChoreAction } from '@/features/chores/chore-status';
import { noteChecklist } from '@/features/chores/note-checklist';
import type { Message } from '@/shared/i18n/message';
import { cn } from '@/shared/lib/cn';
import { hyphenated } from './ChoreFace';
import { NoteChecklist } from './NoteChecklist';

/** Trigger wording: Start and cleaning plan use the same labels. */
export function completeTriggerLabel(title: string, action: ChoreAction): Message {
	return {
		key:
			action === 'catchUp'
				? 'chores.completeDialog.trigger.catchUp'
				: 'chores.completeDialog.trigger.complete',
		values: { title },
	};
}

/** Second step when completing, shared by Start and cleaning plan. */
export function ChoreCompleteDialog({
	open,
	title,
	busy,
	error,
	nextAssignee,
	notes,
	onCancel,
	onConfirm,
}: {
	open: boolean;
	title: string;
	busy: boolean;
	error: string | null;
	nextAssignee?: NextAssignee | null;
	/** What counts as done, when the chore has such a note. */
	notes?: string | null;
	onCancel: () => void;
	onConfirm: () => void;
}): ReactElement {
	const t = useTranslations('chores.completeDialog');
	const checklist = noteChecklist(notes);
	const upNext =
		nextAssignee === undefined
			? 'unknown'
			: nextAssignee
				? nextAssignee.isSelf
					? 'self'
					: 'named'
				: 'nobody';
	return (
		<AlertDialog
			open={open}
			onOpenChange={(next) => {
				if (!next && !busy) onCancel();
			}}
		>
			<AlertDialogContent className="w-[calc(100%-2rem)]">
				<AlertDialogHeader className="@container">
					<AlertDialogTitle
						className={cn('hyphens-manual @max-[15rem]:hyphens-auto', hyphenated(title))}
					>
						{t('title', { title })}
					</AlertDialogTitle>
					<AlertDialogDescription>
						{t('description', { upNext, name: nextAssignee?.name ?? '' })}
					</AlertDialogDescription>
				</AlertDialogHeader>
				{checklist && (
					<div className="flex max-h-[35dvh] shrink-0 flex-col overflow-y-auto rounded-lg bg-muted px-3 py-2">
						<p className="text-sm font-medium">{t('notesLabel')}</p>
						<NoteChecklist lines={checklist} />
					</div>
				)}
				{notes && !checklist && (
					<p className="whitespace-pre-line break-words rounded-lg bg-muted px-3 py-2 text-sm">
						<span className="font-medium">{t('notesLabel')}</span> {notes}
					</p>
				)}
				{error && (
					<Alert variant="destructive">
						<AlertDescription>{error}</AlertDescription>
					</Alert>
				)}
				<AlertDialogFooter>
					<AlertDialogCancel disabled={busy} className="min-h-11">
						{t('cancel')}
					</AlertDialogCancel>
					<Button
						onClick={() => {
							if (!busy) onConfirm();
						}}
						// aria-disabled instead of disabled: focus stays on the button while saving.
						aria-disabled={busy}
						className="aria-disabled:opacity-50"
						aria-label={t('confirmAria', { title })}
					>
						{busy ? (
							<>
								<Spinner data-icon="inline-start" aria-hidden />
								{t('saving')}
							</>
						) : (
							t('confirm')
						)}
					</Button>
				</AlertDialogFooter>
			</AlertDialogContent>
		</AlertDialog>
	);
}
