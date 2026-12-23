import { useLocale, useTranslations } from 'next-intl';
import { FieldError } from '@/components/ui/field';
import { ThingPhoto } from '@/components/ui/thing';
import { formatEuroCents } from '@/core/utils/money';
import { AmountInput } from '@/features/expenses/components/AmountInput';
import type { ExpenseSplitShare } from '@/features/expenses/expense-types';
import { cn } from '@/shared/lib/cn';
import type { Thing } from '@/shared/things';
import { headPhoto, hideBrokenPhoto } from './photo-place';
import { typedAmount } from './typed-amount';

interface AmountFieldProps {
	id: string;
	value: string;
	onChange: (value: string) => void;
	currency: string;
	/** What would be saved right now; null while the form does not add up. */
	splits: readonly ExpenseSplitShare[] | null;
	identityMemberId: string;
	/** What the money went on, as far as the description tells. */
	picture: Thing;
	/** The keyboard takes half of the sheet. */
	compact: boolean;
	error: string | undefined;
	disabled: boolean;
	enterKeyHint: 'next' | 'done';
	onEnter: () => void;
}

/** The amount as the largest thing in the sheet, beside a picture of what it was for. */
export function AmountField({
	id,
	value,
	onChange,
	currency,
	splits,
	identityMemberId,
	picture,
	compact,
	error,
	disabled,
	enterKeyHint,
	onEnter,
}: AmountFieldProps) {
	const locale = useLocale();
	const t = useTranslations('expenses-form.fields');
	const mine = splits?.find((split) => split.debtorMemberId === identityMemberId);
	const share = mine && formatEuroCents(mine.amountCents, currency, { locale });
	const length = Math.max(4, value.length) + (currency === 'EUR' ? 1 : currency.length);
	// A long amount takes its room from the picture first.
	const box = Math.max(120, 216 - Math.max(0, length - 6) * 32) * (compact ? 0.76 : 1);
	return (
		<div
			onErrorCapture={hideBrokenPhoto}
			className={cn(
				'@container relative shrink-0 overflow-hidden px-5',
				// Room for the picture under the amount, on phones that have it.
				picture === 'coins' ? 'pb-6' : compact ? 'pb-9' : 'pb-12 [@media(min-height:44rem)]:pb-17',
			)}
		>
			{picture !== 'coins' && (
				<ThingPhoto
					key={picture}
					thing={picture}
					box={box}
					className="thing-shadow absolute animate-in duration-230 ease-[cubic-bezier(0.22,1,0.36,1)] fade-in-0 zoom-in-[0.88]"
					style={headPhoto(picture, box, compact ? '4rem' : '5.9rem')}
				/>
			)}
			{/* Keeps its height while a longer amount gets smaller type. */}
			<div className={cn('flex items-center', compact ? 'min-h-16' : 'min-h-27')}>
				<AmountInput
					id={id}
					label={t('amount')}
					value={value}
					onChange={(next) => onChange(typedAmount(next, value, locale))}
					currency={currency}
					rem={compact ? 4.25 : 5.2}
					invalid={Boolean(error)}
					disabled={disabled}
					enterKeyHint={enterKeyHint}
					onEnter={onEnter}
				/>
			</div>
			{error ? (
				<FieldError
					id={`${id}-error`}
					className="relative w-fit rounded-2xl bg-popover px-3.5 py-2"
				>
					{error}
				</FieldError>
			) : (
				<p
					aria-live="polite"
					className={cn('relative leading-tight', compact ? 'min-h-6' : 'min-h-12 *:block')}
				>
					{share && (
						<>
							<span className="text-sm font-medium">{t('yourShare')}</span>{' '}
							<span
								className="font-bold tracking-tight whitespace-nowrap"
								style={{
									fontSize: `min(${compact ? 1.125 : 1.5}rem, ${(100 / (share.length * 0.58)).toFixed(1)}cqi)`,
								}}
							>
								{share}
							</span>
						</>
					)}
				</p>
			)}
		</div>
	);
}
