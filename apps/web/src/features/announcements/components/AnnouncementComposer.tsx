'use client';
import { useLocale, useTranslations } from 'next-intl';
import { type KeyboardEvent, type ReactElement, type RefObject, useState } from 'react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Drawer, DrawerContent, DrawerFooter } from '@/components/ui/drawer';
import { CalendarPlusIcon, CloseIcon, PinIcon } from '@/components/ui/icons';
import { ImageUploader } from '@/components/wg/ImageUploader';
import { SheetBar } from '@/components/wg/SheetBar';
import { SubmitButton } from '@/components/wg/SubmitButton';
import type { Appointment } from '@/features/announcements/appointment';
import { appointmentFromText } from '@/features/announcements/appointment-from-text';
import type { AnnouncementKind } from '@/features/announcements/components/announcement-types';
import { CONTENT_MAX } from '@/features/announcements/constants';
import { nextEmptyField } from '@/features/announcements/flat-info';
import type { Locale } from '@/shared/i18n/locale';
import { type Message, useMessage } from '@/shared/i18n/message';
import { cn } from '@/shared/lib/cn';
import { AnnouncementFields } from './AnnouncementFields';
import { AppointmentFields } from './AppointmentFields';
import { FlatInfoTemplates } from './FlatInfoTemplates';
import { SheetBody } from './SheetBody';

interface AnnouncementComposerProps {
	open: boolean;
	/** Trigger to which focus returns after closing. */
	finalFocusRef: RefObject<HTMLElement | null>;
	authorName: string;
	submitting: boolean;
	kind: AnnouncementKind;
	onKindChange: (kind: AnnouncementKind) => void;
	content: string;
	onContentChange: (value: string) => void;
	/** The content without the fields of a template that are still empty. */
	written: string;
	pinned: boolean;
	onPinnedChange: (value: boolean) => void;
	textareaRef: RefObject<HTMLTextAreaElement | null>;
	imageUrl: string | null;
	onImageUrlChange: (value: string | null) => void;
	appointment: Appointment | null;
	onAppointmentChange: (value: Appointment | null) => void;
	shareCode: string;
	error: Message | null;
	onClose: () => void;
	onSubmit: () => void;
}

export function AnnouncementComposer({
	open,
	finalFocusRef,
	authorName,
	submitting,
	kind,
	onKindChange,
	content,
	onContentChange,
	written,
	pinned,
	onPinnedChange,
	textareaRef,
	imageUrl,
	onImageUrlChange,
	appointment,
	onAppointmentChange,
	shareCode,
	error,
	onClose,
	onSubmit,
}: AnnouncementComposerProps): ReactElement {
	const t = useTranslations('pinboard.composer');
	const locale = useLocale() as Locale;
	const render = useMessage();
	// Posting while the image still uploads would publish the post without it.
	const [imageUploading, setImageUploading] = useState(false);
	const hasImage = Boolean(imageUrl) || imageUploading;

	function pickTemplate(text: string): void {
		onContentChange(text);
		onPinnedChange(true);
		const field = textareaRef.current;
		// Within the tap, or iOS keeps the keyboard down; the text is there with the next frame.
		field?.focus();
		// Behind the colon of the first field.
		const start = text.indexOf(':') + 2;
		requestAnimationFrame(() => field?.setSelectionRange(start, start));
	}

	function leadToNextField(event: KeyboardEvent<HTMLTextAreaElement>): void {
		const field = event.currentTarget;
		if (event.key !== 'Enter' || event.nativeEvent.isComposing) return;
		if (field.selectionStart !== field.selectionEnd) return;
		const next = nextEmptyField(content, field.selectionEnd);
		if (next === null) return;
		event.preventDefault();
		field.setSelectionRange(next, next);
	}

	return (
		<Drawer
			open={open}
			onOpenChange={(next) => {
				if (!next && !submitting) onClose();
			}}
		>
			<DrawerContent initialFocus={textareaRef} finalFocus={finalFocusRef} aria-busy={submitting}>
				<SheetBar title={t('title')} />
				<SheetBody
					footer={
						<DrawerFooter>
							<span
								id="announcement-count"
								className={`self-end text-xs text-muted-foreground ${content.length < CONTENT_MAX * 0.8 ? 'sr-only' : ''}`}
							>
								{content.length}/{CONTENT_MAX}
							</span>
							{error && (
								<Alert id="announcement-error" variant="destructive">
									<AlertDescription>{render(error)}</AlertDescription>
								</Alert>
							)}
							<SubmitButton
								missing={written ? null : 'text'}
								pending={submitting}
								pendingLabel={t('posting')}
								disabled={imageUploading}
								onClick={onSubmit}
							>
								{t('post')}
							</SubmitButton>
						</DrawerFooter>
					}
				>
					<AnnouncementFields
						id="announcement-content"
						authorName={authorName}
						content={content}
						onContentChange={onContentChange}
						kind={kind}
						onKindChange={onKindChange}
						textareaRef={textareaRef}
						busy={submitting}
						describedBy={error ? 'announcement-error' : 'announcement-count'}
						hasImage={hasImage}
						onKeyDown={pinned ? leadToNextField : undefined}
					>
						<div className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-1">
							<div className={cn('min-w-0', hasImage && 'mb-1 w-full')}>
								<ImageUploader
									shareCode={shareCode}
									purpose="announcement"
									value={imageUrl}
									onChange={onImageUrlChange}
									disabled={submitting}
									imageLabel={t('imageLabel')}
									onUploadingChange={setImageUploading}
								/>
							</div>
							<Button
								variant="ghost"
								disabled={submitting}
								onClick={() =>
									onAppointmentChange(
										appointment ? null : appointmentFromText(content, new Date(), locale),
									)
								}
								// Looks like the picture button beside it.
								className="min-h-11 gap-2.5 px-0 text-sm text-muted-foreground hover:bg-transparent active:bg-transparent [&_svg]:size-5.5"
							>
								{appointment ? <CloseIcon aria-hidden /> : <CalendarPlusIcon aria-hidden />}
								{t(appointment ? 'removeDate' : 'date')}
							</Button>
							<Button
								variant="ghost"
								disabled={submitting}
								aria-pressed={pinned}
								onClick={() => onPinnedChange(!pinned)}
								className="min-h-11 gap-2.5 px-0 text-sm text-muted-foreground hover:bg-transparent active:bg-transparent aria-pressed:text-foreground [&_svg]:size-5.5"
							>
								<PinIcon className={cn(pinned && 'rotate-45')} aria-hidden />
								{t(pinned ? 'pinned' : 'pin')}
							</Button>
						</div>
						{pinned && (
							<p className="-mt-3 text-sm text-pretty text-muted-foreground">{t('pinnedHint')}</p>
						)}
						{kind === 'info' && !written && !hasImage && (
							<FlatInfoTemplates onPick={pickTemplate} disabled={submitting} />
						)}
						{appointment && (
							<AppointmentFields
								value={appointment}
								onChange={onAppointmentChange}
								disabled={submitting}
							/>
						)}
					</AnnouncementFields>
				</SheetBody>
			</DrawerContent>
		</Drawer>
	);
}
