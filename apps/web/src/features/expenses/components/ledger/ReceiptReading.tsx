'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { prepareUploadImage } from '@/components/wg/prepare-upload-image';
import { captureException } from '@/core/infra/capture-client';
import { formatEuroCents } from '@/core/utils/money';
import { OcrInitializationError, ocrErrorKey } from '@/features/expenses/ocr-error';
import {
	foundNothing,
	type ReadReceipt,
	type ReceiptFormValues,
	type ReceiptSuggestion,
	receiptSuggestion,
} from '@/features/expenses/receipt-suggestion';
import { dateTimeFormat } from '@/shared/i18n/intl';
import { dayMonthOptions, type Locale } from '@/shared/i18n/locale';
import { type Message, useMessage } from '@/shared/i18n/message';

type State =
	| { step: 'idle'; error?: Message }
	| { step: 'reading' }
	| { step: 'read'; receipt: ReadReceipt }
	| { step: 'applied' };

/**
 * Offers to read amount, shop and day from the picture just picked. Reading runs on the device and
 * the form only changes on the second tap. Give it a key per file, so a new picture starts over.
 */
export function ReceiptReading({
	file,
	current,
	disabled,
	onApply,
}: {
	file: File;
	current: ReceiptFormValues;
	disabled: boolean;
	onApply: (suggestion: ReceiptSuggestion) => void;
}) {
	const locale = useLocale() as Locale;
	const t = useTranslations('expenses-form.extras');
	const message = useMessage();
	const [state, setState] = useState<State>({ step: 'idle' });
	const alive = useRef(true);
	const block = useRef<HTMLDivElement>(null);
	useEffect(() => {
		alive.current = true;
		return () => {
			alive.current = false;
		};
	}, []);
	// The last rows of the form: what appears here would lie below its edge.
	useEffect(() => {
		if (state.step !== 'applied') block.current?.scrollIntoView({ block: 'nearest' });
	}, [state]);

	async function read(): Promise<void> {
		setState({ step: 'reading' });
		try {
			// A chunk that does not arrive means the same as an engine that does not load.
			const { parseReceipt, runOcrOnImage } = await import('@/features/expenses/ocr').catch(
				(cause: unknown) => {
					throw new OcrInitializationError(false, cause);
				},
			);
			const text = await runOcrOnImage(await prepareUploadImage(file), undefined, { locale });
			const receipt = parseReceipt(text, new Date(), locale);
			if (alive.current) setState({ step: 'read', receipt });
		} catch (err) {
			captureException(err, { action: 'receiptOcr' });
			if (alive.current) setState({ step: 'idle', error: { key: ocrErrorKey(err) } });
		}
	}

	if (state.step === 'applied') return null;
	const suggestion =
		state.step === 'read' ? receiptSuggestion(state.receipt, current, locale) : null;
	const details = suggestion && [
		suggestion.amountCents && formatEuroCents(suggestion.amountCents, 'EUR', { locale }),
		suggestion.description,
		suggestion.occurredOn &&
			dateTimeFormat(locale, { ...dayMonthOptions(locale), timeZone: 'UTC' }).format(
				new Date(suggestion.occurredOn),
			),
	];

	return (
		<div ref={block} className="flex scroll-mb-7 flex-col items-start gap-2 pb-3">
			{state.step === 'read' ? (
				<>
					<output className="block max-w-full text-meta [overflow-wrap:anywhere]">
						{details
							? t('receiptFound', { details: details.filter(Boolean).join(' · ') })
							: t(foundNothing(state.receipt) ? 'receiptNothing' : 'receiptMatches')}
					</output>
					{suggestion && (
						<Button
							type="button"
							size="sm"
							className="min-h-8"
							disabled={disabled}
							onClick={() => {
								onApply(suggestion);
								setState({ step: 'applied' });
							}}
						>
							{t('receiptApply')}
						</Button>
					)}
				</>
			) : (
				<>
					{state.step === 'idle' && state.error && (
						<p role="alert" className="text-meta text-destructive-text">
							{message(state.error)}
						</p>
					)}
					<Button
						type="button"
						variant="secondary"
						size="sm"
						className="min-h-8"
						disabled={disabled || state.step === 'reading'}
						onClick={() => void read()}
					>
						{state.step === 'reading' && <Spinner className="size-4" aria-hidden />}
						{t(state.step === 'reading' ? 'readingReceipt' : 'readReceipt')}
					</Button>
				</>
			)}
		</div>
	);
}
