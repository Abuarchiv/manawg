import { decimalSeparator } from '@/shared/i18n/intl';
import { lexiconOrder } from '@/shared/i18n/lexicon';
import { foldText, wordPattern } from '@/shared/i18n/lexicon/fold';
import type { Locale } from '@/shared/i18n/locale';

// French and Polish group thousands with a space; only well-formed groups count. So "Room 2 150 €"
// reads as 2150; the amount is only a prefill the user can edit.
const SPACED = String.raw`[1-9]\d{0,2}(?:[ \u00A0\u202F]\d{3})+(?:[,.]\d{2})?`;
// The other mark of the pair groups thousands: "1.234,50" with a decimal comma, "1,234.50" with a
// point. The way of the other languages counts too, but only with exactly two decimals.
const DECIMAL_COMMA = String.raw`[1-9]\d{0,2}(?:,\d{3})+\.\d{2}|[1-9]\d{0,2}(?:\.\d{3})+(?:,\d{1,2})?|\d{1,5}(?:[,.]\d{1,2})?`;
const DECIMAL_POINT = String.raw`[1-9]\d{0,2}(?:\.\d{3})+,\d{2}|\d{1,5},\d{2}|[1-9]\d{0,2}(?:,\d{3})+(?:\.\d{1,2})?|\d{1,5}(?:\.\d{1,2})?`;

// Currency either before ("€ 35,50") or after ("35 Euro", "12,5 EUR", "35€") the number, between
// euros and cents ("12€50"), or left out as in the Dutch "45,-".
function amountPattern(locale: Locale): RegExp {
	const marked = decimalSeparator(locale) === '.' ? DECIMAL_POINT : DECIMAL_COMMA;
	const number = `${SPACED}|${marked}`;
	const words = lexiconOrder(locale)
		.flatMap((lexicon) => lexicon.money.currencyWords)
		.join('|');
	const amounts = [
		String.raw`(?:€|₺)\s*(?<prefixed>${number})`,
		// Behind a spaced word the cents must end the clause: "10 € 12 Leute" is no 10,12, and a full
		// stop may belong to a date: "10 € 24.12.".
		String.raw`(?<euros>\d{1,5})(?:€(?=\d)| ?(?:€|${words}) (?=\d{2}(?:$|[,;!?)](?!\d))))(?<cents>\d{2})`,
		String.raw`(?<suffixed>${number})\s*(?:€|${words})`,
		`(?<dashed>${number}),[-–]`,
	];
	// A slash bounds an amount ("12€/Person"), but not behind a digit: "1/2 €" is a fraction.
	// A suffix hangs on with an apostrophe in Turkish: "15 TL'lik".
	return new RegExp(
		String.raw`(?<=^|[\s(]|(?<!\d)\/)(?:${amounts.join('|')})(?:['’]\p{L}+)?(?=[\s.,;:!?()/]|$)`,
		'giu',
	);
}

/** The amount as written, without its currency; euros and cents get a decimal mark. */
function readAmount(match: RegExpMatchArray): string | undefined {
	const { prefixed, euros, cents, suffixed, dashed } = match.groups ?? {};
	return euros ? `${euros},${cents}` : (prefixed ?? suffixed ?? dashed);
}

/** The first amount called the total ("insgesamt 60€", "60€ total"), otherwise the first one. */
function pickAmount(text: string, locale: Locale): RegExpMatchArray | undefined {
	const matches = [...text.matchAll(amountPattern(locale))];
	const total = wordPattern(
		lexiconOrder(locale).flatMap((lexicon) => lexicon.receipts.total.map((word) => foldText(word))),
	);
	// A total word labels the amount behind it only within its clause. The dot of a short
	// abbreviation ("ca. 60€") does not end one.
	const before = new RegExp(String.raw`${total}(?:[^,.;!?()]|(?<!\p{L}{4})\.)*$`, 'u');
	// Directly behind an amount it is that amount's label, not the next one's.
	const trailing = new RegExp(String.raw`^\s*${total}`, 'u');
	const behind = new RegExp(`^\\W*${total}`, 'u');
	const end = (match: RegExpMatchArray) => (match.index ?? 0) + match[0].length;
	return (
		matches.find((match, i) => {
			const previous = matches[i - 1];
			const gap = foldText(text.slice(previous ? end(previous) : 0, match.index));
			return before.test(previous ? gap.replace(trailing, '') : gap);
		}) ??
		matches.find((match) => behind.test(foldText(text.slice(end(match))))) ??
		matches[0]
	);
}

/** Without grouping, and with the decimal mark of the interface, as its amount field reads it. */
function normalizeAmountStr(raw: string, locale: Locale): string {
	const decimals = /[.,](\d{1,2})$/.exec(raw);
	const whole = raw.slice(0, decimals?.index).replace(/[.,\s]/g, '');
	return decimals ? `${whole}${decimalSeparator(locale)}${decimals[1]}` : whole;
}

/** The text without the amount and without the punctuation that only belonged to it. */
function withoutAmount(text: string, match: RegExpMatchArray): string {
	const start = match.index ?? 0;
	// "/Person" says what the price is for, so it goes with the price.
	const rest = text.slice(start + match[0].length).replace(/^\s*\/\s*\p{L}+/u, '');
	return (
		`${text.slice(0, start)} ${rest}`
			.replace(/\(\s*\)/g, ' ')
			// Only inside a bracket pair, so that smileys keep their shape.
			.replace(/((?:^|\s)\([^()]*?)[\s,;:]+\)/g, '$1)')
			.replace(/(^|\s)\(\s+/g, '$1(')
			.replace(/\s+[.,;:!?](?=\s|$)/g, ' ')
			.replace(/^[\s.,;:!?–-]+|[\s,;:–-]+$/g, '')
	);
}

interface AnnouncementPrefill {
	title: string;
	amountStr: string | null;
}

export function buildAnnouncementPrefill(content: string, locale: Locale): AnnouncementPrefill {
	const compact = content
		.split('\n')
		.map((line) => line.trim())
		.filter(Boolean)
		.join(' ')
		.slice(0, 120);
	const match = pickAmount(compact, locale);
	const amount = match && readAmount(match);
	const amountStr = amount ? normalizeAmountStr(amount, locale) : null;
	const title = (match ? withoutAmount(compact, match) : compact)
		.replace(/\s+/g, ' ')
		.trim()
		.slice(0, 80);
	return {
		title: title || compact.slice(0, 80),
		amountStr,
	};
}

export function getAnnouncementPrefillHref(
	shareCode: string,
	target: 'shopping' | 'chore' | 'expense',
	prefill: AnnouncementPrefill,
): string {
	const params = new URLSearchParams();
	const encodedShareCode = encodeURIComponent(shareCode);
	if (target === 'shopping') {
		params.set('name', prefill.title);
		return `/wg/${encodedShareCode}/shopping?${params.toString()}`;
	}
	if (target === 'chore') {
		params.set('title', prefill.title);
		return `/wg/${encodedShareCode}/chores?${params.toString()}`;
	}
	params.set('desc', prefill.title);
	if (prefill.amountStr) params.set('amount', prefill.amountStr);
	return `/wg/${encodedShareCode}/expenses?${params.toString()}`;
}
