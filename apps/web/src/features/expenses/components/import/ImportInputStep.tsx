'use client';

import { Check, ChevronDown } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { type Ref, useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Field, FieldLabel } from '@/components/ui/field';
import { Spinner } from '@/components/ui/spinner';
import { Textarea } from '@/components/ui/textarea';
import { ThumbAction } from '@/components/wg/ThumbAction';
import { cn } from '@/shared/lib/cn';
import type { ImportSourceKind } from './ImportSourcePicker';
import { ImportStepHeading } from './ImportStepHeading';
import { SOURCE_GROUNDS, SourcePicture } from './SourcePicture';
import type { ImportInput } from './use-import-input';

/** The native file input stays invisible; the large area is its label. */
function FilePick({
	kind,
	source,
	input,
	disabled,
}: {
	kind: 'csv' | 'screenshot';
	source: ImportSourceKind;
	input: ImportInput;
	disabled: boolean;
}) {
	const t = useTranslations('expenses-import.input');
	const id = `import-${kind}-file`;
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
					'flex min-h-72 cursor-pointer flex-col items-center justify-center gap-1 rounded-[1.875rem] px-5 py-6 text-center peer-focus-visible:ring-3 peer-focus-visible:ring-ring peer-disabled:cursor-default motion-safe:transition-transform motion-safe:active:scale-[0.98]',
					SOURCE_GROUNDS[source],
				)}
			>
				<span className="relative mb-5">
					<SourcePicture
						source={source}
						height={140}
						className="duration-500 ease-[cubic-bezier(0.25,1.35,0.5,1)] animate-in fade-in-0 zoom-in-50 slide-in-from-bottom-10"
					/>
					{input.pickedFileName && !disabled && (
						<span
							aria-hidden
							className="absolute -right-4 -bottom-3 flex size-12 items-center justify-center rounded-full bg-yellow text-on-yellow shadow-float duration-300 ease-[cubic-bezier(0.25,1.6,0.5,1)] animate-in zoom-in-0"
						>
							<Check className="size-6" strokeWidth={3} />
						</span>
					)}
				</span>
				<span
					className={cn(
						'max-w-full text-lg font-bold',
						input.pickedFileName
							? 'line-clamp-2 [overflow-wrap:anywhere]'
							: 'text-balance hyphens-auto [overflow-wrap:break-word]',
					)}
				>
					{input.pickedFileName ?? t(`${kind}.fallback`)}
				</span>
				<span id={`${id}-hint`} className="text-meta text-balance">
					{input.pickedFileName ? t(`${kind}.change`) : t(`${kind}.hint`)}
				</span>
			</label>
			{input.ocrRunning && (
				<output className="flex items-center gap-2.5 pt-4 text-sm">
					<Spinner aria-hidden />
					{t('screenshot.running')}
				</output>
			)}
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
	openWhen = false,
}: {
	kind: 'csv' | 'screenshot';
	value: string;
	invalid: boolean;
	disabled: boolean;
	onChange: (value: string) => void;
	/** Expands once when the condition becomes true (e.g. OCR result ready); collapsing stays possible. */
	openWhen?: boolean;
}) {
	const t = useTranslations('expenses-import.input');
	const detailsRef = useRef<HTMLDetailsElement>(null);
	const id = kind === 'csv' ? 'import-csv-textarea' : 'import-ocr';
	useEffect(() => {
		if (openWhen && detailsRef.current) detailsRef.current.open = true;
	}, [openWhen]);
	return (
		<details ref={detailsRef} className="group">
			<summary className="flex min-h-11 cursor-pointer list-none items-center justify-center gap-1.5 rounded-full text-body font-semibold outline-none focus-visible:ring-3 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
				{t(`${kind}.summary`)}
				<ChevronDown
					className="size-4.5 transition-transform duration-200 group-open:rotate-180"
					aria-hidden
				/>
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
	onPreview: () => void;
	/** The error of the last attempt, right under the question. */
	error: React.ReactNode;
}

export function ImportInputStep({
	headingRef,
	source,
	input,
	busy,
	onPreview,
	error,
}: ImportInputStepProps) {
	const t = useTranslations('expenses-import');
	const { ocrRunning, inputStatus } = input;
	const kind = source === 'ocr_screenshot' ? 'screenshot' : 'csv';
	const value = kind === 'csv' ? input.rawPayload : input.ocrText;
	const locked = busy || ocrRunning || inputStatus === 'reading';
	return (
		<section className="flex flex-col gap-5">
			<ImportStepHeading headingRef={headingRef}>
				{kind === 'screenshot' ? t('input.headingImage') : t('input.headingFile')}
			</ImportStepHeading>
			{error}
			<div className="flex flex-col gap-3">
				<FilePick kind={kind} source={source} input={input} disabled={locked} />
				<ManualInput
					kind={kind}
					value={value}
					invalid={inputStatus === 'error' && value.length > 0}
					disabled={locked}
					onChange={input.setManualPayload}
					openWhen={kind === 'screenshot' && value.length > 0}
				/>
			</div>
			<ThumbAction bar>
				<Button
					size="lg"
					className="w-full"
					disabled={locked || inputStatus !== 'ready' || input.rawPayload.trim().length === 0}
					onClick={onPreview}
				>
					{busy && <Spinner data-icon="inline-start" aria-hidden />}
					{t('actions.next')}
				</Button>
			</ThumbAction>
		</section>
	);
}
