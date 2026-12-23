import { useLocale, useTranslations } from 'next-intl';
import type { Ref } from 'react';
import { FieldError } from '@/components/ui/field';
import { useWg } from '@/components/wg/WgContextProvider';
import { formatEuroCents } from '@/core/utils/money';
import { AmountInput } from '@/features/expenses/components/AmountInput';
import type { ExpenseCategory } from '@/features/expenses/expense-categories';
import type { RecurringFormState } from '@/features/expenses/hooks/use-recurring-form';
import { useMessage } from '@/shared/i18n/message';
import { cn } from '@/shared/lib/cn';
import { WallLeaf } from './WallLeaf';

export const AMOUNT_ID = 'recurring-amount';

/**
 * Strong shade of each ground. The digits have it while they are missing; the pages below the leaf
 * and the light on the ground are mixed from it.
 */
export const CATEGORY_INKS: Record<ExpenseCategory, string> = {
	groceries: 'text-[#2d5015] dark:text-[#d2edbd]',
	household: 'text-[#43347a] dark:text-[#dcd4fa]',
	housing: 'text-[#224664] dark:text-[#c5dcf4]',
	leisure: 'text-[#74223e] dark:text-[#f8cbd9]',
	transport: 'text-[#6a3b0b] dark:text-[#f6d8b6]',
	other: 'text-[#5a4800] dark:text-[#f4e4a0]',
};

/** Top of the form: what one booking costs and the day it comes next. Takes the ink around it. */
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
						emptyTone="text-inherit"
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
				<WallLeaf
					day={form.nextDueAt ? new Date(`${form.nextDueAt}T00:00`) : null}
					compact={compact}
				/>
			</div>
		</div>
	);
}
