import { useLocale } from 'next-intl';
import { type CSSProperties, useState } from 'react';
import { Input } from '@/components/ui/input';
import { formatAmountInput, parseAmount } from '@/core/utils/amount';
import { currencySign } from '@/core/utils/money';
import { currencyDigits } from '@/core/validators/currencies';
import { numberFormat } from '@/shared/i18n/intl';
import { cn } from '@/shared/lib/cn';

/**
 * Width and room for the sign of a share field: "€" needs little, "F CFA" much, and amounts in
 * such currencies are long.
 */
export function shareFieldStyle(sign: string, rem: number): CSSProperties {
	return {
		width: `calc(${rem}rem + ${sign.length - 1}ch)`,
		paddingRight: `calc(${sign.length * 0.85}ch + 1.5rem)`,
	};
}

interface AmountInputProps {
	id: string;
	label: string;
	value: string;
	onChange: (value: string) => void;
	currency: string;
	/** Largest type size; longer amounts and large text shrink to the size container around it. */
	rem: number;
	/** Colour of the digits while nothing is entered. */
	emptyTone?: string;
	/** The message is next to it, with the id `${id}-error`. */
	invalid: boolean;
	disabled: boolean;
	enterKeyHint: 'next' | 'done';
	/** Instead of what the key does by itself. */
	onEnter?: () => void;
}

/** The amount as the largest thing in a form. The field grows with what is typed. */
export function AmountInput({
	id,
	label,
	value,
	onChange,
	currency,
	rem,
	emptyTone = 'text-foreground/70',
	invalid,
	disabled,
	enterKeyHint,
	onEnter,
}: AmountInputProps) {
	const locale = useLocale();
	const [typing, setTyping] = useState(false);
	const amount = parseAmount(value, currency, locale);
	const digits = currencyDigits(currency);
	// "1450" reads "1.450,00" once the field is left. Not while typing: a group of thousands that
	// lacks one digit is not an amount.
	const text =
		typing || amount === null
			? value
			: numberFormat(locale, {
					minimumFractionDigits: digits,
					maximumFractionDigits: digits,
				}).format(amount / 10 ** digits);
	const placeholder = formatAmountInput(0, currency, locale);
	const shown = text || placeholder;
	// English writes the sign before the number.
	const { sign, first: signFirst } = currencySign(currency, locale);
	const fontSize = `min(${rem}rem, ${(100 / ((shown.length + sign.length) * 0.46)).toFixed(2)}cqi)`;
	return (
		<label
			htmlFor={id}
			className={cn(
				'relative -ml-[0.05em] flex w-fit cursor-text items-baseline gap-[0.1em] leading-[1.15] font-cut',
				invalid ? 'text-destructive-text' : value ? 'text-foreground' : emptyTone,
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
					value={text}
					onChange={(event) => onChange(event.target.value)}
					onFocus={(event) => {
						// At once: with the next render, the text the browser just selected would be replaced.
						const input = event.currentTarget;
						const all = input.selectionEnd === text.length && input.selectionStart === 0;
						input.value = value;
						if (all) input.select();
						setTyping(true);
					}}
					onBlur={() => setTyping(false)}
					placeholder={placeholder}
					disabled={disabled}
					enterKeyHint={enterKeyHint}
					onKeyDown={(event) => {
						if (!onEnter || event.key !== 'Enter' || event.nativeEvent.isComposing) return;
						event.preventDefault();
						onEnter();
					}}
					aria-label={label}
					aria-invalid={invalid ? true : undefined}
					aria-describedby={invalid ? `${id}-error` : undefined}
					style={{ fontSize }}
					className="absolute inset-0 h-full rounded-xl border-0 bg-transparent p-0 text-center leading-[inherit] font-[inherit] tracking-[inherit] outline-offset-0! placeholder:text-inherit focus-visible:ring-0 disabled:bg-transparent disabled:opacity-100 aria-invalid:ring-0"
				/>
			</span>
			<span
				aria-hidden
				className={cn('text-[0.66em] font-bold', signFirst && 'order-first -mr-[0.12em]')}
			>
				{sign}
			</span>
		</label>
	);
}
