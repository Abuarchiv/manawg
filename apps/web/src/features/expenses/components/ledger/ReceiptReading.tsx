'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { prepareUploadImage } from '@/components/wg/prepare-upload-image';
import { captureException } from '@/core/infra/capture-client';
import { formatMoney } from '@/core/utils/money';
import { OcrInitializationError, ocrErrorKey } from '@/features/expenses/ocr-error';
import {
	type ReadReceipt,
	type ReceiptFormValues,
	type ReceiptSuggestion,
	receiptDay,
	receiptOutcome,
} from '@/features/expenses/receipt-suggestion';
import type { Locale } from '@/shared/i18n/locale';
import { type Message, useMessage } from '@/shared/i18n/message';
import { cn } from '@/shared/lib/cn';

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
	currency,
	current,
	uploading,
	disabled,
	onApply,
}: {
	file: File;
	/** Of the form; the receipt is read in it. */
	currency: string;
	current: ReceiptFormValues;
	/** The picture grows the row above once its upload settles. */
	uploading: boolean;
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
	const result = useRef<HTMLOutputElement>(null);
	const applyButton = useRef<HTMLButtonElement>(null);
	// The read button goes away with the focus on it: hand that on, unless it is elsewhere by now.
	const handFocusOn = useRef(false);
	// The last rows of the form: what appears here would lie below its edge. A frame later, so
	// that this wins over the scroll to the picture above.
	// biome-ignore lint/correctness/useExhaustiveDependencies: a settled upload moves this block
	useEffect(() => {
		if (state.step === 'applied') return;
		const frame = requestAnimationFrame(() => block.current?.scrollIntoView({ block: 'nearest' }));
		return () => cancelAnimationFrame(frame);
	}, [state, uploading]);
	// Before paint: the sheet takes the focus itself if it finds it lost.
	useLayoutEffect(() => {
		if (state.step !== 'read' || !handFocusOn.current) return;
		(applyButton.current ?? result.current)?.focus({ preventScroll: true });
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
			const receipt = parseReceipt(text, new Date(), locale, currency);
			if (!alive.current) return;
			const node = block.current;
			const held = document.activeElement;
			handFocusOn.current = !!node && (!held || node.contains(held) || held.contains(node));
			setState({ step: 'read', receipt });
		} catch (err) {
			captureException(err, { action: 'receiptOcr' });
			if (alive.current) setState({ step: 'idle', error: { key: ocrErrorKey(err) } });
		}
	}

	const outcome =
		state.step === 'read' ? receiptOutcome(state.receipt, current, currency, locale) : undefined;
	const suggestion = outcome?.kind === 'offer' ? outcome.suggestion : null;
	let text = '';
	if (suggestion) {
		const { amountCents, description, occurredOn } = suggestion;
		const details = [
			amountCents && formatMoney(amountCents, currency, { locale }),
			description,
			occurredOn && receiptDay(occurredOn, locale, new Date()),
		];
		text = t('receiptFound', { details: details.filter(Boolean).join(' · ') });
	} else if (outcome) {
		text = t(outcome.kind === 'matches' ? 'receiptMatches' : 'receiptNothing');
	}

	return (
		<div
			ref={block}
			className={cn(
				'flex scroll-mb-7 flex-col items-start gap-2',
				state.step !== 'applied' && 'pb-3',
			)}
		>
			{/* Always there, so that a screen reader announces what appears in it. */}
			<output
				ref={result}
				tabIndex={-1}
				className="block max-w-full text-meta [overflow-wrap:anywhere] empty:sr-only"
			>
				{text}
			</output>
			{suggestion && (
				<Button
					ref={applyButton}
					type="button"
					size="sm"
					className="min-h-8"
					disabled={disabled}
					onClick={() => {
						onApply(suggestion);
						// The offer goes away; the sheet keeps the focus.
						block.current?.closest<HTMLElement>('[role="dialog"]')?.focus({ preventScroll: true });
						setState({ step: 'applied' });
					}}
				>
					{t('receiptApply')}
				</Button>
			)}
			{state.step === 'idle' && state.error && (
				<p role="alert" className="text-meta text-destructive-text">
					{message(state.error)}
				</p>
			)}
			{(state.step === 'idle' || state.step === 'reading') && (
				<Button
					type="button"
					variant="secondary"
					size="sm"
					className="min-h-8 data-disabled:opacity-50"
					disabled={disabled || state.step === 'reading'}
					focusableWhenDisabled
					onClick={(event) => {
						// Safari does not focus a tapped button.
						event.currentTarget.focus({ preventScroll: true });
						void read();
					}}
				>
					{state.step === 'reading' && <Spinner className="size-4" aria-hidden />}
					{t(state.step === 'reading' ? 'readingReceipt' : 'readReceipt')}
				</Button>
			)}
		</div>
	);
}
