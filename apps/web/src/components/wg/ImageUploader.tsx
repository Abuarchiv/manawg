'use client';

import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import { ErrorBox } from '@/components/app/ErrorBox';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { CloseIcon, PhotoIcon, PhotoOffIcon, PlusIcon } from '@/components/ui/icons';
import { Spinner } from '@/components/ui/spinner';
import { ThingPhoto } from '@/components/ui/thing';
import { PRIVATE_IMAGE_MIME_TYPES } from '@/core/infra/private-image-policy';
import { isPendingImageToken } from '@/core/offline/offline-images';
import { type Message, useMessage } from '@/shared/i18n/message';
import { cn } from '@/shared/lib/cn';
import { ImagePreviewDialog } from './ImagePreviewDialog';
import { MAX_UPLOAD_MB, useImageUpload } from './use-image-upload';

interface Props {
	shareCode: string;
	purpose: 'expense' | 'announcement';
	value: string | null;
	onChange: (url: string | null) => void;
	disabled?: boolean;
	imageLabel?: string;
	/** True while a file is being prepared or uploaded, so the form can hold its submit. */
	onUploadingChange?: (uploading: boolean) => void;
	/** The file as picked, also where it cannot be uploaded; null once it is removed. */
	onPick?: (file: File | null) => void;
}

function UploadFeedback({ error, notice }: { error: Message | null; notice: Message | null }) {
	const message = useMessage();
	return (
		<>
			{error && (
				<div className="mt-2">
					<ErrorBox>{message(error)}</ErrorBox>
				</div>
			)}
			{notice && (
				<output className="mt-2 block text-meta text-muted-foreground" aria-live="polite">
					{message(notice)}
				</output>
			)}
		</>
	);
}

export function ImageUploader({
	shareCode,
	purpose,
	value,
	onChange,
	disabled = false,
	imageLabel,
	onUploadingChange,
	onPick,
}: Props) {
	const t = useTranslations('shell.upload');
	const { uploading, error, notice, featureDisabled, localPreview, handleFile, remove } =
		useImageUpload({ shareCode, purpose, value, onChange, disabled });
	const onUploadingChangeRef = useRef(onUploadingChange);
	onUploadingChangeRef.current = onUploadingChange;
	useEffect(() => {
		onUploadingChangeRef.current?.(uploading);
	}, [uploading]);
	// A closed form must not stay blocked by an upload it does not show.
	useEffect(() => () => onUploadingChangeRef.current?.(false), []);
	const [previewOpen, setPreviewOpen] = useState(false);
	// The chosen picture shows at once, while its upload still runs.
	const [picked, setPicked] = useState<string | null>(null);
	useEffect(() => () => (picked ? URL.revokeObjectURL(picked) : undefined), [picked]);
	const label = imageLabel ?? (purpose === 'expense' ? t('receiptImage') : t('postImage'));
	const asLine = purpose === 'announcement';

	if (value || (uploading && picked)) {
		const pending = isPendingImageToken(value);
		const previewSrc = pending ? localPreview : value;
		return (
			<>
				<div
					className="relative aspect-[4/3] w-full overflow-hidden rounded-3xl bg-secondary bg-cover bg-center"
					style={picked ? { backgroundImage: `url("${picked}")` } : undefined}
				>
					{previewSrc ? (
						<button
							type="button"
							tabIndex={0}
							onClick={(event) => {
								// Safari does not focus a tapped button, and the preview returns focus to it.
								event.currentTarget.focus({ preventScroll: true });
								setPreviewOpen(true);
							}}
							aria-label={t('enlarge', { label })}
							className="block size-full outline-none focus-visible:ring-3 focus-visible:ring-ring focus-visible:ring-inset motion-safe:transition-transform motion-safe:duration-150 motion-safe:active:scale-[0.98]"
						>
							{/* biome-ignore lint/performance/noImgElement: blob preview or storage URL, next/image cannot optimise it */}
							<img
								src={previewSrc}
								alt={t(pending ? 'altPrepared' : 'altUploaded', { label })}
								className="size-full object-cover"
							/>
						</button>
					) : (
						!picked && (
							<div className="flex h-full items-center justify-center text-sm text-muted-foreground">
								{t('preparing')}
							</div>
						)
					)}
					{(uploading || pending) && (
						<output className="absolute bottom-3 left-3 flex items-center gap-2 rounded-full bg-black/65 px-3.5 py-2 text-sm font-semibold text-white">
							{uploading && <Spinner className="size-4" aria-hidden />}
							{uploading ? t('uploading') : t('offlineReady')}
						</output>
					)}
					{value && (
						<Button
							size="icon"
							type="button"
							onClick={() => {
								setPicked(null);
								onPick?.(null);
								remove();
							}}
							aria-label={t('removeImage', { label })}
							disabled={disabled || uploading}
							className="absolute top-3 right-3 bg-black/65 text-white hover:bg-black/80 active:bg-black/80"
						>
							<CloseIcon aria-hidden />
						</Button>
					)}
				</div>
				{previewOpen && previewSrc && (
					<ImagePreviewDialog
						src={previewSrc}
						label={label}
						onClose={() => setPreviewOpen(false)}
					/>
				)}
				<UploadFeedback error={error} notice={notice} />
			</>
		);
	}

	if (featureDisabled) {
		return (
			<Alert className="rounded-2xl">
				<PhotoOffIcon aria-hidden />
				<AlertDescription>{t('notConfigured')}</AlertDescription>
			</Alert>
		);
	}

	const formats = t('formats', { max: String(MAX_UPLOAD_MB) });
	return (
		<div>
			<label
				className={cn(
					'flex items-center transition-[scale,background-color] duration-150 motion-safe:active:scale-[0.98] has-focus-visible:ring-3 has-focus-visible:ring-ring',
					asLine
						? 'min-h-11 w-fit gap-2.5 rounded-full font-semibold text-muted-foreground'
						: 'gap-3.5 rounded-3xl bg-secondary p-3 pr-4 active:bg-accent',
					disabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer',
				)}
			>
				{asLine ? (
					<>
						<PhotoIcon className="size-5.5" aria-hidden />
						<span>{t('addImage')}</span>
						<span className="sr-only">{formats}</span>
					</>
				) : (
					<>
						<span
							aria-hidden
							className="flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-card"
						>
							<ThingPhoto thing="receipt" box={64} className="mt-3 -rotate-8" />
						</span>
						<span className="min-w-0 flex-1 leading-snug">
							<span className="block text-body font-semibold">{t('addImage')}</span>
							<span className="block text-meta text-pretty text-muted-foreground">{formats}</span>
						</span>
						<span
							aria-hidden
							className="flex size-10 shrink-0 items-center justify-center rounded-full bg-brand text-on-brand"
						>
							<PlusIcon className="size-5" strokeWidth={2.5} />
						</span>
					</>
				)}
				<input
					type="file"
					accept={PRIVATE_IMAGE_MIME_TYPES.join(',')}
					className="sr-only"
					aria-label={t('chooseLabel')}
					disabled={disabled || uploading}
					onChange={(e) => {
						const file = e.target.files?.[0];
						if (file) {
							setPicked(URL.createObjectURL(file));
							onPick?.(file);
							void handleFile(file);
						}
						e.currentTarget.value = '';
					}}
				/>
			</label>
			<UploadFeedback error={error} notice={notice} />
		</div>
	);
}
