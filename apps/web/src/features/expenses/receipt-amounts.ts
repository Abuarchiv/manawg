import { currencyMarks } from '@/core/utils/currency-marks';
import { currencySign } from '@/core/utils/money';
import { currencyDigits } from '@/core/validators/currencies';
import { AMOUNT_MAX_CENTS } from '@/features/expenses/expense-constants';
import type { Locale } from '@/shared/i18n/locale';
import { markPattern } from '@/shared/lib/currency-words';

export const DATE_PATTERN = /(\d{1,2})[./-](\d{1,2})[./-](\d{2,4})/;
const BOUNDARY_LOOKBEHIND = 40;

// Currencies a receipt is likely to name beside an amount of its own.
const NAMED_CURRENCIES = [
	...['EUR', 'USD', 'GBP', 'CHF', 'JPY', 'PLN'],
	...['CZK', 'SEK', 'NOK', 'DKK', 'HUF', 'TRY'],
];

/** How shops write the dollar of their own country beside the bare "$". */
const LOCAL_DOLLARS: Record<string, readonly string[]> = {
	AUD: ['a$', 'au$'],
	BRL: ['r$'],
	CAD: ['c$', 'ca$'],
	HKD: ['hk$'],
	MXN: ['mx$'],
	NZD: ['nz$'],
	SGD: ['s$', 'sg$'],
	TWD: ['nt$'],
	USD: ['us$'],
};

/** How amounts of one currency are printed, and what marks an amount as another one's. */
export function amountFormat(currency: string, locale: Locale) {
	const digits = currencyDigits(currency);
	const marks = [
		...new Set([...currencyMarks(currency, locale), ...(LOCAL_DOLLARS[currency] ?? [])]),
	];
	const own = markPattern(marks);
	const others = [...NAMED_CURRENCIES, 'TL'].flatMap((code) =>
		code === 'TL' ? [code] : [code, currencySign(code, 'en').sign],
	);
	const foreign = markPattern(
		others.map((mark) => mark.toLowerCase()).filter((mark) => !marks.includes(mark)),
	);
	// "US$" in a flat with another dollar; the sign inside the own "R$" is none of its own.
	const foreignDollar = String.raw`(?<!\p{L})(?!${own})\p{L}+\$`;
	const foreignSign = String.raw`(?!${own})(?!(?<=\p{L})\$)\p{Sc}`;
	// Without decimals "18:30" would read as two amounts.
	const clock = digits === 0 ? String.raw`|\d:` : '';
	const clockBehind = digits === 0 ? String.raw`|:\d` : '';
	// The first alternative is a space between thousands groups, as in "1 234,50".
	const decimals = digits === 0 ? '(?:[.,]00)?' : `[.,]\\d{${digits}}`;
	const number = String.raw`[1-9]\d{0,2}(?:[ \u00A0\u202F]\d{3})+${decimals}|\d+(?:[.,]\d+)*`;
	const pattern = new RegExp(
		String.raw`(?:(?<=(?<!\p{L})${own})|(?<![\p{L}\d.,/+−-]|${foreignSign}|${foreignDollar}\s*${clock}))` +
			String.raw`(?<!\d[\u00A0\u202F'’])(${number})(?:\s*${own}(?!\p{L}))?` +
			String.raw`(?![\p{L}\d.,/+−%\u00A0\u202F'’-]|\s*${foreign}(?!\p{L})|\s*(?:${foreignSign}|%)${clockBehind})`,
		'giu',
	);
	return {
		currency,
		digits,
		marks,
		pattern,
		foreignBefore: new RegExp(
			String.raw`(?:(?<!\p{L})${foreign}|${foreignDollar}|${foreignSign})\s*$`,
			'iu',
		),
		ownBefore: new RegExp(String.raw`${own}\s*$`, 'iu'),
		ownMarked: new RegExp(`${own}$`, 'iu'),
		danglingMark: new RegExp(String.raw`(?<!\p{L})${own}$`, 'iu'),
		ownAll: new RegExp(own, 'giu'),
	};
}

export type AmountFormat = ReturnType<typeof amountFormat>;

/** A printed number as an amount in the smallest unit: exactly the decimals of the currency. */
function parseOcrAmount(raw: string, digits: number): number | null {
	let joined = raw.replace(/\s/g, '');
	const decimals = digits === 0 ? '' : `[.,]\\d{${digits}}`;
	// Where no decimals exist, some receipts still print ",00".
	if (digits === 0) joined = joined.replace(/^(.*\d)[.,]00$/, '$1');
	const grouped = (mark: string, other: string) =>
		`[1-9]\\d{0,2}(?:${mark}\\d{3})+${digits === 0 ? '' : `${other}\\d{${digits}}`}`;
	const valid = new RegExp(`^(?:${grouped('\\.', ',')}|${grouped(',', '\\.')}|\\d+${decimals})$`);
	if (!valid.test(joined)) return null;
	const amount = Number(joined.replace(/[.,]/g, ''));
	return Number.isSafeInteger(amount) && amount <= AMOUNT_MAX_CENTS ? amount : null;
}

function hasWholeAmountBoundary(
	line: string,
	match: RegExpMatchArray,
	format: AmountFormat,
): boolean {
	const start = match.index ?? 0;
	const before = line.slice(Math.max(0, start - BOUNDARY_LOOKBEHIND), start);
	const after = line.slice(start + match[0].length);
	const precedingNumber = before.match(
		/(?:^|[^\p{L}\d.,])(\d+(?:[.,]\d+)*)(?:[\s\u00A0\u202F'’]+)$/u,
	)?.[1];
	if (
		precedingNumber &&
		parseOcrAmount(precedingNumber, format.digits) === null &&
		!DATE_PATTERN.test(precedingNumber)
	) {
		return false;
	}
	if (/[+\-−]\s*$/u.test(before) || /^\s*[+\-−]/u.test(after)) return false;
	return !format.foreignBefore.test(before);
}

/**
 * Without decimals a bare "1280" may as well be a postcode or a phone number: it needs the
 * currency beside it, grouping or a total label.
 */
function isBareInteger(line: string, match: RegExpMatchArray, format: AmountFormat): boolean {
	return (
		format.digits === 0 &&
		/^\d+$/.test(match[1] ?? '') &&
		!format.ownMarked.test(match[0]) &&
		!format.ownBefore.test(line.slice(0, match.index))
	);
}

export function readAmount(
	line: string,
	format: AmountFormat,
	{ spacedGroups = true, labelled = false } = {},
): number | null {
	// Trailing dates, times and counts ("12.05.2026", "18:30", "Tisch 4") are not amounts; the
	// last token that reads as money wins.
	const amountCents = Array.from(line.matchAll(format.pattern))
		.filter((match) => hasWholeAmountBoundary(line, match, format))
		.filter((match) => spacedGroups || !/\s/.test(match[1] ?? ''))
		.filter((match) => labelled || !isBareInteger(line, match, format))
		.reduceRight<number | null>(
			(found, m) => found ?? parseOcrAmount(m[1] ?? '', format.digits),
			null,
		);
	return amountCents !== null && amountCents > 0 ? amountCents : null;
}
