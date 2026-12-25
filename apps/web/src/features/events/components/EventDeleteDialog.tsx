import { useTranslations } from 'next-intl';
import { useState } from 'react';
import {
	AlertDialog,
	AlertDialogAction,
	AlertDialogCancel,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogFooter,
	AlertDialogHeader,
	AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Spinner } from '@/components/ui/spinner';

/** What a deletion takes away: an event of its own, a series with all its dates, or one of them. */
export type EventDeletion = 'single' | 'series' | 'occurrence';

const TITLES = {
	single: 'titleEvent',
	series: 'titleSeries',
	occurrence: 'titleOccurrence',
} as const;

export function EventDeleteDialog({
	kind,
	title,
	busy,
	onCancel,
	onConfirm,
}: {
	/** Null while the dialog is closed. */
	kind: EventDeletion | null;
	title: string;
	busy: boolean;
	onCancel: () => void;
	onConfirm: () => void;
}) {
	const t = useTranslations('events');
	// The words stay while the dialog fades out.
	const [shown, setShown] = useState<EventDeletion>('single');
	if (kind && kind !== shown) setShown(kind);
	return (
		<AlertDialog
			open={kind !== null}
			onOpenChange={(open) => {
				if (!open) onCancel();
			}}
		>
			<AlertDialogContent className="w-[calc(100%-2rem)]">
				<AlertDialogHeader>
					<AlertDialogTitle>{t(`deleteDialog.${TITLES[shown]}`)}</AlertDialogTitle>
					<AlertDialogDescription>
						{t('deleteDialog.description', { kind: shown, title })}
					</AlertDialogDescription>
				</AlertDialogHeader>
				<AlertDialogFooter>
					<AlertDialogCancel disabled={busy} className="min-h-11">
						{t('actions.cancel')}
					</AlertDialogCancel>
					<AlertDialogAction
						variant="destructive"
						onClick={onConfirm}
						disabled={busy}
						className="min-h-11"
					>
						{busy && <Spinner data-icon="inline-start" aria-hidden />}
						{busy ? t('actions.deleting') : t('actions.delete')}
					</AlertDialogAction>
				</AlertDialogFooter>
			</AlertDialogContent>
		</AlertDialog>
	);
}
