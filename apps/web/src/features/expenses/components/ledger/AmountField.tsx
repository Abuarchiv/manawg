import { useLocale, useTranslations } from 'next-intl';
import { FieldError } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { ThingPhoto } from '@/components/ui/thing';
import { formatEuroInput, parseEuroAmount } from '@/core/utils/amount';
import { formatEuroCents } from '@/core/utils/money';
import type { ExpenseSplitShare } from '@/features/expenses/expense-types';
import { cn } from '@/shared/lib/cn';
import type { Thing } from '@/shared/things';
import { headPhoto } from './photo-place';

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
	const shown = value || t('amountPlaceholder');
	const suffix = currency === 'EUR' ? '€' : currency;
	// English writes the sign before the number.
	const signFirst = !/^\d/.test(formatEuroCents(0, currency, { locale }));
	const length = shown.length + suffix.length;
	// Shrinks with the number of characters, so long amounts and large text stay on one line.
	const fontSize = `min(${compact ? 4.25 : 5.2}rem, ${(100 / (length * 0.62)).toFixed(2)}cqi)`;
	// A long amount takes its room from the picture first.
	const box = Math.max(120, 216 - Math.max(0, length - 6) * 32) * (compact ? 0.76 : 1);
	/** "24" becomes "24,00" once the field is left, like the amounts below it. */
	function complete() {
		const euros = parseEuroAmount(value, locale);
		const formatted = euros === null ? value : formatEuroInput(euros, locale);
		if (formatted !== value) onChange(formatted);
	}
	return (
		<div
			className={cn(
				'@container relative shrink-0 overflow-hidden px-5',
				// Room for the picture under the amount, on phones that have it.
				compact ? 'pb-9' : 'pb-12 [@media(min-height:44rem)]:pb-17',
			)}
		>
			<ThingPhoto
				key={picture}
				thing={picture}
				box={box}
				className="thing-shadow absolute animate-in duration-230 ease-[cubic-bezier(0.22,1,0.36,1)] fade-in-0 zoom-in-[0.88]"
				style={headPhoto(picture, box, compact ? '4rem' : '5.9rem')}
			/>
			{/* Keeps its height while a longer amount gets smaller type. */}
			<div className={cn('flex items-center', compact ? 'min-h-16' : 'min-h-27')}>
				<label
					htmlFor={id}
					className={cn(
						'relative -ml-[0.05em] flex cursor-text items-baseline gap-[0.1em] leading-[1.15] font-extrabold tracking-[-0.045em]',
						error && 'text-destructive-text',
					)}
					style={{ fontSize }}
				>
					{/* An input does not grow with its text, so invisible text sets the width. */}
					<span className="relative">
						<span aria-hidden className="invisible px-[0.04em] whitespace-pre">
							{shown}
						</span>
						<Input
							id={id}
							type="text"
							inputMode="decimal"
							autoComplete="off"
							value={value}
							onChange={(event) => onChange(event.target.value)}
							onBlur={complete}
							placeholder={t('amountPlaceholder')}
							disabled={disabled}
							enterKeyHint={enterKeyHint}
							onKeyDown={(event) => {
								if (event.key !== 'Enter' || event.nativeEvent.isComposing) return;
								event.preventDefault();
								complete();
								onEnter();
							}}
							aria-label={t('amount')}
							aria-invalid={error ? true : undefined}
							aria-describedby={error ? `${id}-error` : undefined}
							style={{ fontSize }}
							className="absolute inset-0 h-full rounded-none border-0 bg-transparent p-0 text-center leading-[inherit] font-[inherit] tracking-[inherit] placeholder:text-foreground/70 focus-visible:ring-0 disabled:bg-transparent disabled:opacity-100 aria-invalid:ring-0 aria-invalid:placeholder:text-destructive-text"
						/>
					</span>
					<span
						aria-hidden
						className={cn(
							'text-[0.72em] font-bold',
							signFirst && 'order-first -mr-[0.12em]',
							!value && !error && 'text-foreground/70',
						)}
					>
						{suffix}
					</span>
				</label>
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
					{mine && (
						<>
							<span className="text-sm font-medium">{t('yourShare')}</span>{' '}
							<span className={cn('font-bold tracking-tight', compact ? 'text-lg' : 'text-2xl')}>
								{formatEuroCents(mine.amountCents, currency, { locale })}
							</span>
						</>
					)}
				</p>
			)}
		</div>
	);
}
