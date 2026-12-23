'use client';

import { useTranslations } from 'next-intl';
import type { Ref } from 'react';
import { Button, buttonVariants } from '@/components/ui/button';
import { Field, FieldLabel } from '@/components/ui/field';
import { CheckIcon } from '@/components/ui/icons';
import { Spinner } from '@/components/ui/spinner';
import { Textarea } from '@/components/ui/textarea';
import { ThumbAction } from '@/components/wg/ThumbAction';
import { cn } from '@/shared/lib/cn';
import { type ImportSourceKind, SOURCE_KEYS } from './ImportSourcePicker';
import { ImportStepHeading } from './ImportStepHeading';
import { SOURCE_GROUNDS, SourcePicture } from './SourcePicture';
import type { ImportInput } from './use-import-input';

/** The native file input stays invisible; the large area is its label and until a file is there the main action. */
function FilePick({
	kind,
	source,
	input,
	disabled,
	refused,
}: {
	kind: 'csv' | 'screenshot';
	source: ImportSourceKind;
	input: ImportInput;
	disabled: boolean;
	refused: boolean;
}) {
	const t = useTranslations('expenses-import.input');
	const id = `import-${kind}-file`;
	const { pickedFileName, inputStatus, ocrRunning } = input;
	const accepted = pickedFileName !== null && inputStatus === 'ready' && !refused;
	return (
		<div className="relative">
			<input
				id={id}
				type="file"
				accept={kind === 'csv' ? '.csv,text/csv' : 'image/*'}
				aria-label={t(`${kind}.ariaLabel`)}
				aria-describedby={`${id}-hint`}
				disabled={disabled}
				onChange={(event) => {
					const file = event.target.files?.[0];
					if (file) {
						if (kind === 'csv') input.handleCsvFile(file);
						else void input.handleOcrFile(file);
					}
					// The same file must be selectable again after a rejection.
					event.target.value = '';
				}}
				className="peer sr-only"
			/>
			<label
				htmlFor={id}
				className={cn(
					'flex min-h-[max(300px,40dvh)] cursor-pointer flex-col items-center justify-center gap-2 rounded-[1.875rem] px-[min(1.25rem,4vw)] py-6 text-center peer-focus-visible:ring-3 peer-focus-visible:ring-ring peer-disabled:cursor-default motion-safe:transition-transform motion-safe:active:scale-[0.98]',
					SOURCE_GROUNDS[source],
				)}
			>
				<span className="relative mb-3">
					<SourcePicture
						source={source}
						size="min(160px, 19dvh)"
						className="duration-500 ease-[cubic-bezier(0.25,1.35,0.5,1)] animate-in fade-in-0 zoom-in-50 slide-in-from-bottom-10"
					/>
					{accepted && (
						<span
							aria-hidden
							className="absolute -right-4 -bottom-3 flex size-[48px] items-center justify-center rounded-full bg-yellow text-on-yellow shadow-float duration-300 ease-[cubic-bezier(0.25,1.6,0.5,1)] animate-in zoom-in-0"
						>
							<CheckIcon className="size-[24px]" strokeWidth={3} />
						</span>
					)}
				</span>
				{pickedFileName && (
					<span
						id={`${id}-hint`}
						className="line-clamp-2 max-w-full text-lg font-bold [overflow-wrap:anywhere]"
					>
						{pickedFileName}
					</span>
				)}
				{accepted && <span className="text-meta">{t(`${kind}.change`)}</span>}
				{ocrRunning && (
					<span role="status" className="flex items-center gap-2.5 text-left text-meta">
						<Spinner aria-hidden />
						{t('screenshot.running')}
					</span>
				)}
				{!accepted && !disabled && (
					<span
						className={cn(
							buttonVariants({ size: 'lg' }),
							'px-[min(1.5rem,5vw)]',
							pickedFileName && 'mt-1.5',
						)}
					>
						{pickedFileName ? t(`${kind}.change`) : t(`${kind}.fallback`)}
					</span>
				)}
				{!pickedFileName && (
					<span id={`${id}-hint`} className="text-meta text-balance">
						{t(`${kind}.hint`)}
					</span>
				)}
			</label>
		</div>
	);
}

/** The export as text, for whoever cannot pick a file or has to correct what the picture gave. */
function ManualInput({
	kind,
	value,
	invalid,
	disabled,
	onChange,
}: {
	kind: 'csv' | 'screenshot';
	value: string;
	invalid: boolean;
	disabled: boolean;
	onChange: (value: string) => void;
}) {
	const t = useTranslations('expenses-import.input');
	const id = kind === 'csv' ? 'import-csv-textarea' : 'import-ocr';
	return (
		// What was read from a picture wants a look, so it starts open.
		<details open={kind === 'screenshot'}>
			<summary className="flex min-h-11 cursor-pointer list-none items-center justify-center rounded-lg text-center text-body font-semibold underline underline-offset-4 outline-none focus-visible:ring-3 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
				{t(`${kind}.summary`)}
			</summary>
			<Field className="pt-3" data-invalid={invalid} data-disabled={disabled}>
				<FieldLabel htmlFor={id}>{t(`${kind}.label`)}</FieldLabel>
				<Textarea
					id={id}
					value={value}
					onChange={(event) => onChange(event.target.value)}
					disabled={disabled}
					aria-invalid={invalid || undefined}
					aria-describedby={invalid ? 'import-error' : undefined}
					placeholder={t(`${kind}.placeholder`)}
					className="min-h-40"
				/>
			</Field>
		</details>
	);
}

interface ImportInputStepProps {
	headingRef: Ref<HTMLHeadingElement>;
	source: ImportSourceKind;
	input: ImportInput;
	busy: boolean;
	/** What was given holds no usable expenses; only another file or a correction helps. */
	refused: boolean;
	onPreview: () => void;
	/** The error of the last attempt, right under the question. */
	error: React.ReactNode;
}

export function ImportInputStep({
	headingRef,
	source,
	input,
	busy,
	refused,
	onPreview,
	error,
}: ImportInputStepProps) {
	const t = useTranslations('expenses-import');
	const { rawPayload, inputStatus } = input;
	const kind = source === 'ocr_screenshot' ? 'screenshot' : 'csv';
	const locked = busy || inputStatus === 'reading';
	return (
		<section className="flex flex-col gap-5">
			<ImportStepHeading
				headingRef={headingRef}
				hint={source === 'tricount_csv' && t('source.tricount.hint')}
			>
				{kind === 'screenshot'
					? t('input.headingImage')
					: t('input.headingFile', { source: t(`source.${SOURCE_KEYS[source]}.title`) })}
			</ImportStepHeading>
			{error}
			<div className="flex flex-col gap-3">
				<FilePick kind={kind} source={source} input={input} disabled={locked} refused={refused} />
				{(kind === 'csv' || (input.pickedFileName && inputStatus !== 'reading')) && (
					<ManualInput
						kind={kind}
						value={rawPayload}
						invalid={inputStatus === 'error' && rawPayload.length > 0}
						disabled={locked}
						onChange={(text) => input.setManualPayload(text, { keepFile: kind === 'screenshot' })}
					/>
				)}
			</div>
			{inputStatus === 'ready' && !refused && (
				<ThumbAction bar>
					<Button
						size="lg"
						className="w-full duration-200 animate-in fade-in-0 slide-in-from-bottom-4"
						disabled={busy}
						focusableWhenDisabled
						aria-busy={busy}
						onClick={onPreview}
					>
						{busy && <Spinner data-icon="inline-start" aria-hidden />}
						{t('actions.next')}
					</Button>
				</ThumbAction>
			)}
		</section>
	);
}
