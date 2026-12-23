'use client';

import type { LucideIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useRef } from 'react';
import { Button } from '@/components/ui/button';
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle,
} from '@/components/ui/dialog';

type ConfirmDialogVariant = 'default' | 'danger';

interface ConfirmDialogProps {
	open: boolean;
	onClose: () => void;
	onConfirm: () => void;
	title: string;
	description: string;
	confirmLabel?: string;
	cancelLabel?: string;
	variant?: ConfirmDialogVariant;
	icon?: LucideIcon;
}

export function ConfirmDialog({
	open,
	onClose,
	onConfirm,
	title,
	description,
	confirmLabel,
	cancelLabel,
	variant = 'default',
	icon: Icon,
}: ConfirmDialogProps) {
	const t = useTranslations('shell.ui');
	const cancelBtnRef = useRef<HTMLButtonElement>(null);

	const handleConfirm = () => {
		onConfirm();
		onClose();
	};

	return (
		<Dialog
			open={open}
			onOpenChange={(nextOpen) => {
				if (!nextOpen) onClose();
			}}
		>
			<DialogContent initialFocus={cancelBtnRef} finalFocus={true}>
				<DialogHeader className="@container">
					<DialogTitle className="flex items-start gap-2">
						{Icon && <Icon className="size-5 shrink-0" aria-hidden="true" />}
						<span className="min-w-0 hyphens-manual wrap-break-word @max-[15rem]:hyphens-auto">
							{title}
						</span>
					</DialogTitle>
					<DialogDescription className="wrap-break-word">{description}</DialogDescription>
				</DialogHeader>
				<DialogFooter className="flex-col *:min-h-13 *:w-full *:hyphens-auto *:text-base">
					<Button ref={cancelBtnRef} type="button" onClick={onClose} variant="secondary">
						{cancelLabel ?? t('cancel')}
					</Button>
					<Button
						type="button"
						onClick={handleConfirm}
						variant={variant === 'danger' ? 'destructive' : 'default'}
					>
						{confirmLabel ?? t('confirm')}
					</Button>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	);
}
