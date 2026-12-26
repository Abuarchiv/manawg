'use client';
import { useLocale, useTranslations } from 'next-intl';
import { type ReactElement, type RefObject, useState } from 'react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Drawer, DrawerContent, DrawerFooter } from '@/components/ui/drawer';
import { CalendarPlusIcon, CloseIcon } from '@/components/ui/icons';
import { ImageUploader } from '@/components/wg/ImageUploader';
import { SheetBar } from '@/components/wg/SheetBar';
import { SubmitButton } from '@/components/wg/SubmitButton';
import type { Appointment } from '@/features/announcements/appointment';
import { appointmentFromText } from '@/features/announcements/appointment-from-text';
import type { AnnouncementKind } from '@/features/announcements/components/announcement-types';
import { CONTENT_MAX } from '@/features/announcements/constants';
import type { Locale } from '@/shared/i18n/locale';
import { type Message, useMessage } from '@/shared/i18n/message';
import { cn } from '@/shared/lib/cn';
import { AnnouncementFields } from './AnnouncementFields';
import { AppointmentFields } from './AppointmentFields';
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
								missing={content.trim() ? null : 'text'}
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
					>
						<div className="flex min-w-0 flex-wrap items-center gap-x-5 gap-y-1">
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
						</div>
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
