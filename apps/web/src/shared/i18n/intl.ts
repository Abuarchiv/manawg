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

/** "Mina, Leo und Aylin" */
export function listFormat(locale: Locale): Intl.ListFormat {
	return new Intl.ListFormat(intlTag(locale), { type: 'conjunction' });
}
