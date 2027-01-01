import { currencySign } from '@/core/utils/money';
import { currencyDigits } from '@/core/validators/currencies';
import { decimalSeparator, numberFormat } from '@/shared/i18n/intl';
import type { Locale } from '@/shared/i18n/locale';

const ESCAPE = /[.*+?^${}()|[\]\\]/g;

/** The text without the currency's code or sign, which pasted amounts carry: "12,50 €", "CHF 20". */
function withoutCurrency(value: string, currency: string, locale: Locale): string {
	const names = [currency, currencySign(currency, locale).sign].map((name) =>
		name.replace(ESCAPE, '\\$&'),
	);
	const name = `(?:${names.join('|')})`;
	return value.replace(new RegExp(`^\\s*${name}|${name}\\s*$`, 'gi'), '').trim();
}

/** Digits and a fraction as a whole number of the smallest unit; null when it is no safe number. */
function smallestUnits(whole: string, fraction: string, digits: number): number | null {
	const amount = Number(`${whole || '0'}${fraction.padEnd(digits, '0')}`);
	return Number.isSafeInteger(amount) ? amount : null;
}

/**
 * Point-decimal input accepts both separators because iOS decimal keyboards show the device's.
 * A trailing "," or "." with at most as many digits as the currency has decimals is the decimal
 * mark; other separators group thousands. Where three decimals are possible a comma groups and a
 * point does not; otherwise a three-digit tail is grouping, valid only with ",".
 */
function parsePointDecimal(text: string, digits: number): number | null {
	const joined = text.replace(
		/^([1-9]\d{0,2})((?:\s\d{3})+)(?=[.,]|$)/,
		(_, head: string, rest: string) => head + rest.replace(/\s/g, ''),
	);
	const decimal =
		digits === 3 && /^[1-9]\d{0,2}(?:,\d{3})+$/.test(joined)
			? null
			: new RegExp(`^(.*?)([.,])(\\d{0,${digits}})$`).exec(joined);
	const whole = decimal ? (decimal[1] ?? '') : joined;
	const fraction = decimal?.[3] ?? '';
	if (!whole && !fraction) return null;
	const grouping = decimal?.[2] === ',' ? '.' : ',';
	const grouped = new RegExp(`^[1-9]\\d{0,2}(?:[${grouping}]\\d{3})+$`).test(whole);
	if (!grouped && !/^\d*$/.test(whole)) return null;
	return smallestUnits(whole.split(grouping).join(''), fraction, digits);
}

/** Typed or pasted text as an amount in the smallest unit of the currency; null when it is none. */
export function parseAmount(value: string, currency: string, locale: Locale): number | null {
	const digits = currencyDigits(currency);
	const text = withoutCurrency(value, currency, locale);
	// Without decimals either mark can only group thousands, in every language.
	if (digits === 0 && /^[1-9]\d{0,2}([.,])\d{3}(?:\1\d{3})*$/.test(text)) {
		return smallestUnits(text.replace(/[.,]/g, ''), '', digits);
	}
	if (decimalSeparator(locale) === '.') return parsePointDecimal(text, digits);
	// Space-grouped thousands: "1 234,50".
	const joined = text.replace(
		/^([1-9]\d{0,2})((?:\s\d{3})+)(?=,|$)/,
		(_, head: string, rest: string) => head + rest.replace(/\s/g, ''),
	);
	// Thousands dots of the decimal-comma languages ("1.234,56", "1.200"), only in the strict
	// 3-digit-group form.
	const plain = /^[1-9]\d{0,2}(?:\.\d{3})+(?:,\d*)?$/.test(joined)
		? joined.replace(/\./g, '')
		: joined;
	const match = new RegExp(
		`^(?:(\\d+)(?:[.,](\\d{0,${digits}}))?|[.,](\\d{1,${digits || 1}}))$`,
	).exec(plain);
	if (!match || (digits === 0 && match[3])) return null;
	return smallestUnits(match[1] ?? '', match[2] ?? match[3] ?? '', digits);
}

/** An amount as the text of an amount input: 1250 cents are "12,50" in German, "12.50" in English. */
export function formatAmountInput(amount: number, currency: string, locale: Locale): string {
	const digits = currencyDigits(currency);
	return (amount / 10 ** digits).toFixed(digits).replace('.', decimalSeparator(locale));
}

/** Decimal text with at most two places: 1.5 is "1,5" in German and "1.5" in English, 2 is "2". */
export function formatDecimal(value: number, locale: Locale = 'de'): string {
	return numberFormat(locale, { maximumFractionDigits: 2 }).format(value);
}
