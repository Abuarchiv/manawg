'use client';

import { motion, useTransform } from 'motion/react';
import { useTranslations } from 'next-intl';
import { useLayoutEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { CloseIcon, ZoomInIcon, ZoomOutIcon } from '@/components/ui/icons';
import { usePictureGestures } from './use-picture-gestures';

// Dark glass: readable on the black ground as well as on a picture of white paper.
const onPicture =
	'size-11 bg-black/60 text-white backdrop-blur-md hover:bg-black/75 hover:text-white active:bg-black/75';

/**
 * One picture, full screen in a native modal dialog. Pulling it up or down, a tap next to it,
 * Escape or the button closes it; two fingers, a double tap or the other button enlarge it.
 */
export function ImagePreviewDialog({
	src,
	label,
	onClose,
}: {
	src: string;
	label: string;
	onClose: () => void;
}) {
	const t = useTranslations('shell.imagePreview');
	const dialogRef = useRef<HTMLDialogElement>(null);
	const closeButtonRef = useRef<HTMLButtonElement>(null);
	const { picture, x, y, scale, zoomed, toggleZoom, handlers } = usePictureGestures(onClose);
	const shade = useTransform(() =>
		scale.get() > 1 ? 1 : 1 - Math.min(Math.abs(y.get()) / 320, 1) * 0.75,
	);

	// In the layout phase the dialog is still in the page when it closes, so it can hand focus back.
	useLayoutEffect(() => {
		const dialog = dialogRef.current;
		if (!dialog) return;

		if (!dialog.open) dialog.showModal();
		requestAnimationFrame(() => closeButtonRef.current?.focus());
		// The sheet behind listens for the same key on the document and would close as well.
		const keepEscape = (event: KeyboardEvent) => {
			if (event.key === 'Escape') event.stopPropagation();
		};
		dialog.addEventListener('keydown', keepEscape);

		return () => {
			dialog.removeEventListener('keydown', keepEscape);
			if (dialog.open) dialog.close();
		};
	}, []);

	return (
		<dialog
			ref={dialogRef}
			aria-label={t('dialog', { label })}
			onCancel={(event) => {
				event.preventDefault();
				onClose();
			}}
			className="fixed inset-0 z-50 size-full max-h-none max-w-none overflow-hidden bg-transparent backdrop:bg-transparent"
		>
			<motion.div aria-hidden className="absolute inset-0 bg-black" style={{ opacity: shade }} />
			<div
				{...handlers}
				className="absolute inset-0 flex touch-none items-center justify-center p-2 transition-[scale,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none starting:scale-90 starting:opacity-0"
			>
				{/* biome-ignore lint/performance/noImgElement: blob preview or storage URL, next/image cannot optimise it */}
				<motion.img
					ref={picture}
					src={src}
					alt={t('alt', { label })}
					draggable={false}
					className="max-h-full max-w-full rounded-2xl object-contain select-none [-webkit-touch-callout:none]"
					style={{ x, y, scale }}
				/>
			</div>
			<div className="pointer-events-none absolute inset-x-0 top-0 flex justify-between px-4 pt-[max(1rem,env(safe-area-inset-top))] *:pointer-events-auto">
				<Button
					variant="ghost"
					size="icon"
					type="button"
					onClick={toggleZoom}
					aria-label={t(zoomed ? 'zoomOut' : 'zoomIn', { label })}
					className={onPicture}
				>
					{zoomed ? <ZoomOutIcon aria-hidden /> : <ZoomInIcon aria-hidden />}
				</Button>
				<Button
					variant="ghost"
					size="icon"
					ref={closeButtonRef}
					type="button"
					onClick={onClose}
					aria-label={t('close', { label })}
					className={onPicture}
				>
					<CloseIcon aria-hidden />
				</Button>
			</div>
		</dialog>
	);
}
