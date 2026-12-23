'use client';

import { Check, Plus, ReceiptText, Repeat2 } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { type Dispatch, type RefObject, type SetStateAction, useRef } from 'react';
import { FieldDescription } from '@/components/ui/field';
import { DetailRow } from '@/components/wg/DetailRow';
import { ImageUploader } from '@/components/wg/ImageUploader';
import { SelectRow } from '@/components/wg/SelectRow';
import { RECURRING_INTERVAL_OPTIONS } from '@/features/expenses/expense-constants';
import { nextRepeat } from '@/features/expenses/hooks/next-repeat';
import { dateTimeFormat } from '@/shared/i18n/intl';
import { cn } from '@/shared/lib/cn';

const INTERVALS: number[] = RECURRING_INTERVAL_OPTIONS.map(({ value }) => value);
/** The option for an expense that does not repeat. */
const NEVER = 0;

/** The receipt: a tap on the row opens the file picker, the picture appears below it. */
export function ReceiptRow({
	shareCode,
	imageUrl,
	setImageUrl,
	uploading,
	onUploadingChange,
	disabled,
}: {
	shareCode: string;
	imageUrl: string | null;
	setImageUrl: Dispatch<SetStateAction<string | null>>;
	uploading: boolean;
	onUploadingChange: (uploading: boolean) => void;
	disabled: boolean;
}) {
	const t = useTranslations('expenses-form.extras');
	const rowRef = useRef<HTMLDivElement>(null);
	return (
		<div
			ref={rowRef}
			className={cn(
				'relative scroll-mb-7 border-b border-border has-[input:focus-visible]:rounded-lg has-[input:focus-visible]:ring-3 has-[input:focus-visible]:ring-ring motion-safe:transition-transform motion-safe:has-[label:active]:scale-[0.98]',
				// The picker of the uploader lies invisibly over the row.
				'[&>div>label]:absolute [&>div>label]:inset-0 [&>div>label]:overflow-hidden [&>div>label]:opacity-0',
				(imageUrl || uploading) && 'pb-4',
				'has-[[role=alert],output]:pb-3',
			)}
		>
			<DetailRow icon={ReceiptText} label={t('receipt')} className="border-b-0">
				{imageUrl ? (
					<>
						<Check aria-hidden strokeWidth={3} className="size-4 text-settled" />
						{t('attached')}
					</>
				) : (
					!uploading && (
						<>
							<Plus aria-hidden className="size-4.5" />
							{t('addReceipt')}
						</>
					)
				)}
			</DetailRow>
			<ImageUploader
				shareCode={shareCode}
				purpose="expense"
				value={imageUrl}
				onChange={setImageUrl}
				disabled={disabled}
				imageLabel={t('receipt')}
				onUploadingChange={(next) => {
					onUploadingChange(next);
					// The picture, or why it could not be added.
					if (next || uploading) showLater(rowRef);
				}}
			/>
		</div>
	);
}

/** The last rows of the form: what appears in them would lie below its edge. */
function showLater(row: RefObject<HTMLDivElement | null>): void {
	requestAnimationFrame(() => row.current?.scrollIntoView({ block: 'nearest' }));
}

/** How often the expense comes again; a new one can also be entered once only. */
export function RepeatRow({
	months,
	onChange,
	day,
	disabled,
}: {
	/** Null while the expense does not repeat. */
	months: number | null;
	onChange: (months: number | null) => void;
	/** The day of a new expense, from which the next one follows; missing for a saved fixed cost. */
	day: string | undefined;
	disabled: boolean;
}) {
	const locale = useLocale();
	const t = useTranslations('expenses-form.extras');
	const tRecurring = useTranslations('expenses-recurring.form');
	const rowRef = useRef<HTMLDivElement>(null);
	const next = day && months ? new Date(nextRepeat(day, months).nextDueAt) : null;
	return (
		<div ref={rowRef} className="scroll-mb-7 border-b border-border last:border-b-0 *:border-b-0">
			<SelectRow
				id="expense-repeat"
				icon={Repeat2}
				label={t('repeat')}
				display={months ? tRecurring('every', { months }) : t('never')}
				value={months ?? NEVER}
				onChange={(value) => {
					onChange(Number(value) || null);
					showLater(rowRef);
				}}
				disabled={disabled}
			>
				{day !== undefined && <option value={NEVER}>{t('never')}</option>}
				{[...new Set(months ? [...INTERVALS, months] : INTERVALS)].map((value) => (
					<option key={value} value={value}>
						{tRecurring('every', { months: value })}
					</option>
				))}
			</SelectRow>
			{next && (
				<FieldDescription className="pb-3">
					{t('repeatHint', {
						date: dateTimeFormat(locale, {
							day: 'numeric',
							month: 'long',
							...(next.getFullYear() === new Date().getFullYear() ? {} : { year: 'numeric' }),
						}).format(next),
					})}
				</FieldDescription>
			)}
		</div>
	);
}
