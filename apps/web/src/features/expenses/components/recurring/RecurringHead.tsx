import { useLocale, useTranslations } from 'next-intl';
import type { Ref } from 'react';
import { FieldError } from '@/components/ui/field';
import { ThingPhoto } from '@/components/ui/thing';
import { useWg } from '@/components/wg/WgContextProvider';
import { formatMoney } from '@/core/utils/money';
import { AmountInput } from '@/features/expenses/components/AmountInput';
import type { RecurringFormState } from '@/features/expenses/hooks/use-recurring-form';
import { useMessage } from '@/shared/i18n/message';
import { cn } from '@/shared/lib/cn';
import type { Thing } from '@/shared/things';

export const AMOUNT_ID = 'recurring-amount';

/** Top of the form: what one booking costs, beside the picture the entry will have in the list. */
export function RecurringHead({
	form,
	picture,
	disabled,
	compact,
	onEnter,
	ref,
}: {
	form: RecurringFormState;
	picture: Thing;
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
				compact ? 'pt-2 pb-1' : 'pt-3 pb-2',
				tight && 'pt-2.5 max-[350px]:pt-1.5',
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
				<div className={cn('flex items-center', compact ? 'min-h-13' : 'min-h-16')}>
					<AmountInput
						id={AMOUNT_ID}
						label={t('form.amount')}
						value={form.amountStr}
						onChange={form.changeAmount}
						currency={form.currency}
						rem={compact ? 2.25 : 2.75}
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
							t('row.ownShare', {
								amount: formatMoney(own.amountCents, form.currency, { locale }),
							})}
					</p>
				)}
			</div>
			<ThingPhoto
				// Without a key the last picture would stay until the next one is loaded.
				key={picture}
				thing={picture}
				box={compact ? 56 : 88}
				className="thing-shadow animate-in self-center duration-200 fade-in-0 @max-[16rem]:hidden"
			/>
		</div>
	);
}
