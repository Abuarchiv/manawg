'use client';

import { useTranslations } from 'next-intl';
import { Alert, AlertDescription } from '@/components/ui/alert';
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

interface CommentDeleteDialogProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	own: boolean;
	authorName: string;
	actionSubject: string;
	pending: boolean;
	failed: boolean;
	onDelete: () => void;
}

/** Confirmation before a reply is removed; stays open with an error when that fails. */
export function CommentDeleteDialog({
	open,
	onOpenChange,
	own,
	authorName,
	actionSubject,
	pending,
	failed,
	onDelete,
}: CommentDeleteDialogProps) {
	const t = useTranslations('pinboard.comment');
	return (
		<AlertDialog open={open} onOpenChange={onOpenChange}>
			<AlertDialogContent>
				<AlertDialogHeader>
					<AlertDialogTitle>{t('removeTitle')}</AlertDialogTitle>
					<AlertDialogDescription>
						{t('removeBody', {
							own: own ? 'yes' : 'other',
							author: authorName,
							subject: actionSubject,
						})}
					</AlertDialogDescription>
				</AlertDialogHeader>
				{failed && (
					<Alert variant="destructive">
						<AlertDescription>{t('removeFailed')}</AlertDescription>
					</Alert>
				)}
				<AlertDialogFooter>
					<AlertDialogCancel disabled={pending}>{t('cancel')}</AlertDialogCancel>
					<AlertDialogAction
						variant="destructive"
						disabled={pending}
						aria-label={t('removeConfirmAria', { subject: actionSubject })}
						onClick={onDelete}
					>
						{pending && <Spinner data-icon="inline-start" aria-hidden />}
						{pending ? t('removing') : t('remove')}
					</AlertDialogAction>
				</AlertDialogFooter>
			</AlertDialogContent>
		</AlertDialog>
	);
}
