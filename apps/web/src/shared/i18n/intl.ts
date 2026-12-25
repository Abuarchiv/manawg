import { intlTag, type Locale } from './locale';

const numberFormats = new Map<string, Intl.NumberFormat>();
const dateTimeFormats = new Map<string, Intl.DateTimeFormat>();

export function numberFormat(
	locale: Locale,
	options?: Intl.NumberFormatOptions,
): Intl.NumberFormat {
	const key = `${locale}|${JSON.stringify(options ?? null)}`;
	let format = numberFormats.get(key);
	if (!format) {
		format = new Intl.NumberFormat(intlTag(locale), options);
		numberFormats.set(key, format);
	}
	return format;
}

export function dateTimeFormat(
	locale: Locale,
	options?: Intl.DateTimeFormatOptions,
): Intl.DateTimeFormat {
	const key = `${locale}|${JSON.stringify(options ?? null)}`;
	let format = dateTimeFormats.get(key);
	if (!format) {
		format = new Intl.DateTimeFormat(intlTag(locale), options);
		dateTimeFormats.set(key, format);
	}
	return format;
}

/** The mark between whole and fraction, as Intl writes it for the language. */
export function decimalSeparator(locale: Locale): ',' | '.' {
	const parts = numberFormat(locale).formatToParts(1.5);
	return parts.some((part) => part.type === 'decimal' && part.value === ',') ? ',' : '.';
}

/** French, Polish and Portuguese write "1 250" where others write "1.250" or "1,250". */
export function groupsBySpace(locale: Locale): boolean {
	const parts = numberFormat(locale).formatToParts(10_000);
	return parts.some((part) => part.type === 'group' && /\s/.test(part.value));
}

/** "Mina, Leo und Aylin" */
export function listFormat(locale: Locale): Intl.ListFormat {
	return new Intl.ListFormat(intlTag(locale), { type: 'conjunction' });
}

/** The weekday as narrow as a column of the week; Portuguese spells the whole word as its "short". */
export function shortWeekday(date: Date, locale: Locale, timeZone?: string): string {
	const day = dateTimeFormat(locale, { weekday: 'short', timeZone }).format(date).replace('.', '');
	return locale === 'pt' ? day.slice(0, 3) : day;
}
