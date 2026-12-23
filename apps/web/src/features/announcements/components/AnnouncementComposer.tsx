'use client';
import { useTranslations } from 'next-intl';
import { type ReactElement, type RefObject, useState } from 'react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Drawer, DrawerContent, DrawerFooter } from '@/components/ui/drawer';
import { Spinner } from '@/components/ui/spinner';
import { ImageUploader } from '@/components/wg/ImageUploader';
import { SheetBar } from '@/components/wg/SheetBar';
import type { AnnouncementKind } from '@/features/announcements/components/announcement-types';
import { CONTENT_MAX } from '@/features/announcements/constants';
import { type Message, useMessage } from '@/shared/i18n/message';
import { AnnouncementFields } from './AnnouncementFields';

/** The shared upload area as one line: here a picture is an extra, not the point of the form. */
const IMAGE_LINE =
	'[&_label]:min-h-11 [&_label]:w-fit [&_label]:flex-row [&_label]:rounded-full [&_label]:border-0 [&_label]:bg-transparent [&_label]:p-0 [&_label]:font-semibold [&_label]:text-muted-foreground [&_label>span+span]:sr-only [&_label>svg]:size-5.5';

interface AnnouncementComposerProps {
	open: boolean;
	/** Trigger to which focus returns after closing. */
	finalFocusRef: RefObject<HTMLElement | null>;
	submitting: boolean;
	kind: AnnouncementKind;
	onKindChange: (kind: AnnouncementKind) => void;
	content: string;
	onContentChange: (value: string) => void;
	textareaRef: RefObject<HTMLTextAreaElement | null>;
	imageUrl: string | null;
	onImageUrlChange: (value: string | null) => void;
	shareCode: string;
	error: Message | null;
	onClose: () => void;
	onSubmit: () => void;
}

export function AnnouncementComposer({
	open,
	finalFocusRef,
	submitting,
	kind,
	onKindChange,
	content,
	onContentChange,
	textareaRef,
	imageUrl,
	onImageUrlChange,
	shareCode,
	error,
	onClose,
	onSubmit,
}: AnnouncementComposerProps): ReactElement {
	const t = useTranslations('pinboard.composer');
	const render = useMessage();
	// Posting while the image still uploads would publish the post without it.
	const [imageUploading, setImageUploading] = useState(false);
	return (
		<Drawer
			open={open}
			onOpenChange={(next) => {
				if (!next && !submitting) onClose();
			}}
		>
			<DrawerContent initialFocus={textareaRef} finalFocus={finalFocusRef} aria-busy={submitting}>
				<SheetBar title={t('title')} />
				<div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-5 pt-2 pb-5">
					<AnnouncementFields
						id="announcement-content"
						content={content}
						onContentChange={onContentChange}
						kind={kind}
						onKindChange={onKindChange}
						textareaRef={textareaRef}
						busy={submitting}
						invalid={Boolean(error) && (content.trim() === '' || content.length > CONTENT_MAX)}
						describedBy={error ? 'announcement-error' : 'announcement-count'}
						showThing={!imageUrl}
					>
						<div className={imageUrl ? undefined : IMAGE_LINE}>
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
					</AnnouncementFields>
					{error && (
						<Alert id="announcement-error" variant="destructive">
							<AlertDescription>{render(error)}</AlertDescription>
						</Alert>
					)}
				</div>
				<DrawerFooter>
					<span
						id="announcement-count"
						className={`self-end text-xs text-muted-foreground ${content.length < CONTENT_MAX * 0.8 ? 'sr-only' : ''}`}
					>
						{content.length}/{CONTENT_MAX}
					</span>
					<Button
						type="button"
						size="lg"
						className="w-full"
						onClick={onSubmit}
						disabled={submitting || imageUploading || content.trim().length === 0}
					>
						{submitting && <Spinner data-icon="inline-start" aria-hidden />}
						{submitting ? t('posting') : t('post')}
					</Button>
				</DrawerFooter>
			</DrawerContent>
		</Drawer>
	);
}
