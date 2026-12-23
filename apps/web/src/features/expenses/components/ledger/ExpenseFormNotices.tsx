'use client';

import { useTranslations } from 'next-intl';
import type { Ref } from 'react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';

interface ExpenseFormNoticesProps {
	pendingPrefillDescription: string | null;
	isEditingQueued: boolean;
	formSaving: boolean;
	onAskReplace: () => void;
}

/** Banners above the form fields: a handoff waiting behind an existing draft, a queued edit. */
export function ExpenseFormNotices({
	pendingPrefillDescription,
	isEditingQueued,
	formSaving,
	onAskReplace,
}: ExpenseFormNoticesProps) {
	const t = useTranslations('expenses-form.draft');
	return (
		<>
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
		<Alert ref={ref} variant="destructive">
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
