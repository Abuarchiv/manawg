import { currencyDigits, DEFAULT_CURRENCY } from '@/core/validators/currencies';
import { numberFormat } from '@/shared/i18n/intl';
import type { Locale } from '@/shared/i18n/locale';

/** Rows without a currency are Euro. */
export function normalizeCurrency(currency: string | undefined): string {
	return currency?.trim().toUpperCase() || DEFAULT_CURRENCY;
}

interface FormatMoneyOptions {
	signed?: boolean;
	/** Without decimals, for round amounts in a sentence. */
	whole?: boolean;
	locale?: Locale;
}

/**
 * Formats an amount in the smallest unit of its currency (cents, whole yen) as localized text,
 * German by default. Negatives that round to nothing render as 0, never "-0,00 €"; `signed: true`
 * prefixes positive amounts with "+".
 */
export function formatMoney(
	amount: number,
	currency: string,
	options?: FormatMoneyOptions,
): string {
	const safe = Number.isFinite(amount) ? amount : 0;
	// Comparing with 0 is not enough: it catches -0 but not negatives like -0.4, which arise from
	// split remainders and still render with a minus sign.
	const normalized = Math.round(safe) === 0 ? 0 : safe;
	const digits = currencyDigits(currency);
	const formatted = numberFormat(options?.locale ?? 'de', {
		style: 'currency',
		currency,
		// People write "$" for the money of their own country, not "US$".
		currencyDisplay: 'narrowSymbol',
		minimumFractionDigits: options?.whole ? 0 : digits,
		maximumFractionDigits: options?.whole ? 0 : digits,
	}).format(normalized / 10 ** digits);
	if (options?.signed && normalized > 0) return `+${formatted}`;
	return formatted;
}

/** The sign beside an amount ("€", "zł", "CHF") and whether the language writes it first. */
export function currencySign(currency: string, locale: Locale): { sign: string; first: boolean } {
	const zero = formatMoney(0, currency, { locale });
	return { sign: zero.replace(/\d(?:[\d.,]*\d)?/, '').trim(), first: !/^\d/.test(zero) };
}
