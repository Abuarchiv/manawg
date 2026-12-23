import { useLocale, useTranslations } from 'next-intl';
import type { Ref } from 'react';
import { FieldError } from '@/components/ui/field';
import { CalendarLeaf } from '@/components/wg/CalendarLeaf';
import { useWg } from '@/components/wg/WgContextProvider';
import { formatEuroCents } from '@/core/utils/money';
import { AmountInput } from '@/features/expenses/components/AmountInput';
import type { RecurringFormState } from '@/features/expenses/hooks/use-recurring-form';
import { useMessage } from '@/shared/i18n/message';
import { cn } from '@/shared/lib/cn';

export const AMOUNT_ID = 'recurring-amount';

/** Top of the form: what one booking costs and the day it comes next. */
export function RecurringHead({
	form,
	disabled,
	compact,
	onEnter,
	ref,
}: {
	form: RecurringFormState;
	disabled: boolean;
	/** The keyboard takes half of the sheet: amount and description have to fit above it together. */
	compact: boolean;
	onEnter: () => void;
	ref: Ref<HTMLDivElement>;
}) {
	const t = useTranslations('expenses-recurring');
	const locale = useLocale();
	const message = useMessage();
	const { identity } = useWg();
	const tight = compact && form.amountError !== null;
	const own = form.split.preview?.find((share) => share.debtorMemberId === identity.memberId);
	return (
		<div
			ref={ref}
			className={cn(
				'flex shrink-0 items-start justify-between gap-2 px-5',
				compact ? 'pt-2 pb-8' : 'pt-5 pb-9',
				tight && 'pt-2.5 max-[350px]:pt-1.5 max-[350px]:pb-7',
			)}
		>
			<div className="@container flex min-w-0 flex-1 flex-col">
				<label
					htmlFor={AMOUNT_ID}
					className={cn(
						'pb-1 text-body font-medium text-balance text-foreground',
						// The message about the amount needs the line.
						tight && 'sr-only',
					)}
				>
					{t('form.amount')}
				</label>
				{/* Keeps its height while a longer amount gets smaller type. */}
				<div
					className={cn(
						'flex items-center',
						compact ? 'min-h-13' : 'min-h-[78px] max-[350px]:min-h-[64px]',
					)}
				>
					<AmountInput
						id={AMOUNT_ID}
						label={t('form.amount')}
						value={form.amountStr}
						onChange={form.changeAmount}
						currency="EUR"
						rem={compact ? 2.875 : 4.25}
						emptyTone="text-inherit opacity-55"
						invalid={form.amountError !== null}
						disabled={disabled}
						enterKeyHint={form.description.trim() ? 'done' : 'next'}
						onEnter={onEnter}
					/>
				</div>
				{form.amountError ? (
					<FieldError
						id={`${AMOUNT_ID}-error`}
						className={cn('w-fit rounded-2xl bg-popover px-3.5', compact ? 'py-1' : 'py-2')}
					>
						{message(form.amountError)}
					</FieldError>
				) : (
					<p
						className={cn(
							'min-h-5 text-sm font-medium text-foreground',
							compact && 'max-[350px]:hidden',
						)}
					>
						{own &&
							t('row.ownShare', { amount: formatEuroCents(own.amountCents, 'EUR', { locale }) })}
					</p>
				)}
			</div>
			{/* Large text and a message need the width; the row below names the day as well. */}
			<div className={cn('@max-[16rem]:hidden', tight && 'hidden')}>
				{form.nextDueAt && (
					<CalendarLeaf
						date={new Date(`${form.nextDueAt}T00:00`)}
						width={compact ? '4rem' : '5.5rem'}
						className="mt-1"
					/>
				)}
			</div>
		</div>
	);
}
