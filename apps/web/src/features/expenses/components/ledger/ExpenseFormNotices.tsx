'use client';

import { useTranslations } from 'next-intl';
import type { Ref } from 'react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';

interface ExpenseFormNoticesProps {
	pendingPrefillDescription: string | null;
	/** The form opened on entries from an earlier visit. */
	draftKept: boolean;
	onClearDraft: () => void;
	isEditingQueued: boolean;
	formSaving: boolean;
	onAskReplace: () => void;
}

/** Above the form fields: a draft, a handoff waiting behind it, a queued edit. */
export function ExpenseFormNotices({
	pendingPrefillDescription,
	draftKept,
	onClearDraft,
	isEditingQueued,
	formSaving,
	onAskReplace,
}: ExpenseFormNoticesProps) {
	const t = useTranslations('expenses-form.draft');
	return (
		<>
			{draftKept && !pendingPrefillDescription && (
				<div className="-my-1 flex flex-wrap items-center justify-between gap-x-3 text-sm">
					<p className="min-w-[min(100%,10rem)] flex-1 text-pretty text-muted-foreground">
						{t('kept')}
					</p>
					<Button
						type="button"
						variant="ghost"
						className="-mr-3 ml-auto min-h-11 px-3"
						disabled={formSaving}
						onClick={onClearDraft}
					>
						{t('clear')}
					</Button>
				</div>
			)}
			{pendingPrefillDescription && (
				<Alert>
					<AlertDescription>{t('existingKept')}</AlertDescription>
					<Button
						type="button"
						variant="secondary"
						className="mt-3 w-full"
						disabled={formSaving}
						onClick={onAskReplace}
					>
						{t('replaceWith', { description: pendingPrefillDescription })}
					</Button>
				</Alert>
			)}
			{isEditingQueued && (
				<Alert>
					<AlertDescription className="text-foreground">{t('notSynced')}</AlertDescription>
				</Alert>
			)}
		</>
	);
}

/** Why saving failed; when someone else changed the expense meanwhile, with the way out. */
export function SaveErrorAlert({
	error,
	conflict,
	onReloadServerVersion,
	onKeepDraft,
	ref,
}: {
	error: string;
	conflict: boolean;
	onReloadServerVersion: () => void;
	onKeepDraft: () => void;
	ref: Ref<HTMLDivElement>;
}) {
	const t = useTranslations('expenses-form.actions');
	return (
		// Scrolled into view clear of the soft edge above the save button.
		<Alert ref={ref} variant="destructive" className="scroll-mb-7">
			<AlertDescription>{error}</AlertDescription>
			{conflict && (
				<div className="flex flex-col gap-2 pt-3">
					<Button type="button" variant="secondary" onClick={onReloadServerVersion}>
						{t('loadServer')}
					</Button>
					<Button type="button" variant="secondary" onClick={onKeepDraft}>
						{t('keepDraft')}
					</Button>
				</div>
			)}
		</Alert>
	);
}
