'use client';

import { useTranslations } from 'next-intl';
import { useRef } from 'react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Drawer, DrawerContent, DrawerDescription } from '@/components/ui/drawer';
import { Spinner } from '@/components/ui/spinner';
import { SheetBar } from '@/components/wg/SheetBar';
import { type Message, useMessage } from '@/shared/i18n/message';
import { EmojiPicker } from './EmojiPicker';

interface MessageSheetProps {
	/** What the message menu leads to: more emojis, or the question before deleting. */
	view: 'emoji' | 'delete' | null;
	/** Refused while a request runs: the sheet then stays open. */
	onClose: () => void;
	/** Resolves with the reason when the reaction was not saved. */
	onPickEmoji: (emoji: string) => Promise<Message | null>;
	deleting: boolean;
	error: Message | null;
	onConfirmDelete: () => void;
	finalFocus: () => HTMLElement | boolean;
}

export function MessageSheet({
	view,
	onClose,
	onPickEmoji,
	deleting,
	error,
	onConfirmDelete,
	finalFocus,
}: MessageSheetProps) {
	const t = useTranslations('chat.bubble');
	const render = useMessage();
	// A closing sheet keeps what it showed.
	const shownView = useRef(view);
	if (view) shownView.current = view;
	const deletes = shownView.current === 'delete';
	return (
		<Drawer
			open={view !== null}
			onOpenChange={(next) => {
				if (!next) onClose();
			}}
		>
			<DrawerContent finalFocus={finalFocus} {...(deletes ? { role: 'alertdialog' } : {})}>
				{deletes ? (
					<>
						<SheetBar title={t('deleteTitle')} />
						<div className="flex min-h-0 flex-col gap-5 overflow-y-auto px-5 pb-5">
							<DrawerDescription className="text-center text-body">
								{t('deleteBody')}
							</DrawerDescription>
							{error && (
								<Alert variant="destructive">
									<AlertDescription>{render(error)}</AlertDescription>
								</Alert>
							)}
							<div className="flex flex-col gap-2">
								<Button
									variant="destructive-solid"
									size="lg"
									disabled={deleting}
									onClick={onConfirmDelete}
								>
									{deleting && <Spinner data-icon="inline-start" aria-hidden />}
									{deleting ? t('deleting') : t('deleteConfirm')}
								</Button>
								<Button variant="secondary" size="lg" disabled={deleting} onClick={onClose}>
									{t('cancel')}
								</Button>
							</div>
						</div>
					</>
				) : (
					<EmojiPicker onSelect={onPickEmoji} />
				)}
			</DrawerContent>
		</Drawer>
	);
}
