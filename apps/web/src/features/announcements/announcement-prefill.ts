import { formatAmountInput, parseAmount } from '@/core/utils/amount';
import { currencyMarks } from '@/core/utils/currency-marks';
import { currencySign } from '@/core/utils/money';
import { currencyDigits } from '@/core/validators/currencies';
import { decimalSeparator, groupsBySpace } from '@/shared/i18n/intl';
import { lexiconOrder } from '@/shared/i18n/lexicon';
import { foldText, wordPattern } from '@/shared/i18n/lexicon/fold';
import type { Locale } from '@/shared/i18n/locale';
import { markPattern } from '@/shared/lib/currency-words';
import { HANDED_PARAM, type HandedPrefill } from '@/shared/lib/handed-prefill';

// French and Polish group thousands with a space; only well-formed groups count.
const SPACED = String.raw`[1-9]\d{0,2}(?:[ \u00A0\u202F]\d{3})+(?:[,.]\d{2})?`;
// The other mark of the pair groups thousands: "1.234,50" with a decimal comma, "1,234.50" with a
// point. The way of the other languages counts too, but only with exactly two decimals.
const DECIMAL_COMMA = String.raw`[1-9]\d{0,2}(?:,\d{3})+\.\d{2}|[1-9]\d{0,2}(?:\.\d{3})+(?:,\d{1,2})?|\d{1,5}(?:[,.]\d{1,2})?`;
const DECIMAL_POINT = String.raw`[1-9]\d{0,2}(?:\.\d{3})+,\d{2}|\d{1,5},\d{2}|[1-9]\d{0,2}(?:,\d{3})+(?:\.\d{1,2})?|\d{1,5}(?:\.\d{1,2})?`;
// Without decimals either mark groups thousands, and "12,50" is no amount of 12.
const WHOLE = String.raw`(?:[1-9]\d{0,2}(?:(?:,\d{3})+|(?:\.\d{3})+|(?:[ \u00A0\u202F]\d{3})+)|\d{1,7})(?:[,.]00)?(?![.,]?\d)`;
// With three decimals; which mark is meant is read like the amount field does.
const THOUSANDTHS = String.raw`[1-9]\d{0,2}(?:,\d{3})+\.\d{1,3}|[1-9]\d{0,2}(?:\.\d{3})+,\d{1,3}|\d{1,7}(?:[,.]\d{1,3})?`;

// A plain space, no decimals and no group with a leading zero: "Room 2 150 €" may also be room 2.
const AMBIGUOUS_GROUPS = /^\d{1,3}(?: [1-9]\d{2})+$/;

function numberPattern(currency: string, locale: Locale): string {
	const digits = currencyDigits(currency);
	if (digits === 0) return WHOLE;
	if (digits === 3) return THOUSANDTHS;
	return `${SPACED}|${decimalSeparator(locale) === '.' ? DECIMAL_POINT : DECIMAL_COMMA}`;
}

// The sign, code or word of the flat's currency either before ("€ 35,50") or after ("35 Euro",
// "12,5 EUR", "35€") the number, between euros and cents ("12€50"), or left out as in the Dutch
// "45,-". An amount in another currency is none.
function amountPattern(currency: string, locale: Locale): RegExp {
	const number = numberPattern(currency, locale);
	const words = markPattern(currencyMarks(currency, locale));
	const sign = markPattern([currencySign(currency, locale).sign]);
	const amounts = [
		String.raw`${words}(?:(?<!\p{L})|\s)\s*(?<prefixed>${number})`,
		// Behind a spaced word the cents must end the clause: "10 € 12 Leute" is no 10,12. A full
		// stop may belong to a date ("10 € 24.12."), so it ends only cents above 31.
		...(currencyDigits(currency) === 2
			? [
					String.raw`(?<euros>\d{1,5})(?:${sign}(?=\d)| ?${words} (?=\d{2}(?:$|[,;!?)](?!\d))|(?:3[2-9]|[4-9]\d)\.(?!\s?\d)))(?<cents>\d{2})`,
				]
			: []),
		String.raw`(?<suffixed>${number})\s*${words}`,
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
function pickAmount(text: string, currency: string, locale: Locale): RegExpMatchArray | undefined {
	const matches = [...text.matchAll(amountPattern(currency, locale))];
	const total = wordPattern(
		lexiconOrder(locale).flatMap((lexicon) => lexicon.receipts.total.map((word) => foldText(word))),
	);
	// A total word labels the amount behind it only within its clause. The dot of a short
	// abbreviation ("ca. 60€") does not end one.
	const before = new RegExp(String.raw`${total}(?:[^,.;!?()]|(?<!\p{L}{4})\.)*$`, 'u');
	// Directly behind an amount it is that amount's label, not the next one's.
	const trailing = new RegExp(String.raw`^\s*${total}`, 'u');
	const behind = new RegExp(`^\\W*${total}`, 'u');
	const openers = lexiconOrder(locale).flatMap((lexicon) => lexicon.money.totalOpeners ?? []);
	// Matched as written, so the capitalised German noun stays out.
	const opening = new RegExp(String.raw`[,.;!?(]\s*${wordPattern(openers)}\s*:?\s*$`, 'u');
	const end = (match: RegExpMatchArray) => (match.index ?? 0) + match[0].length;
	return (
		matches.find((match, i) => {
			const previous = matches[i - 1];
			const written = text.slice(previous ? end(previous) : 0, match.index);
			const gap = foldText(written);
			return (
				before.test(previous ? gap.replace(trailing, '') : gap) ||
				(!!previous && opening.test(written))
			);
		}) ??
		matches.find((match) => behind.test(foldText(text.slice(end(match))))) ??
		matches[0]
	);
}

/** As the amount field of the interface reads it: without grouping and with its decimal mark. */
function normalizeAmountStr(raw: string, currency: string, locale: Locale): string | null {
	const digits = currencyDigits(currency);
	if (digits === 0) return raw.replace(/[.,]00$/, '').replace(/[.,\s]/g, '');
	if (digits === 3) {
		const amount = parseAmount(raw, currency, locale);
		return amount === null ? null : formatAmountInput(amount, currency, locale);
	}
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
	/** The whole text, where it is a list: the shopping page asks about each entry. */
	list?: string | undefined;
}

export function buildAnnouncementPrefill(
	content: string,
	currency: string,
	locale: Locale,
): AnnouncementPrefill {
	const compact = content
		.split('\n')
		.map((line) => line.trim())
		.filter(Boolean)
		.join(' ')
		.slice(0, 120);
	const picked = pickAmount(compact, currency, locale);
	// Better no amount than a wrong one: such a number stays in the title as written.
	const unclear =
		!groupsBySpace(locale) && AMBIGUOUS_GROUPS.test((picked && readAmount(picked)) ?? '');
	const match = unclear ? undefined : picked;
	const amount = match && readAmount(match);
	const amountStr = amount ? normalizeAmountStr(amount, currency, locale) : null;
	const title = (amountStr && match ? withoutAmount(compact, match) : compact)
		.replace(/\s+/g, ' ')
		.trim()
		.slice(0, 80);
	return {
		title: title || compact.slice(0, 80),
		amountStr,
	};
}

type Target = HandedPrefill['target'];

/** What the form of the target is filled with; it waits in the tab's storage. */
export function announcementHandover(target: Target, prefill: AnnouncementPrefill): HandedPrefill {
	if (target === 'shopping') {
		return { target, text: prefill.list ?? prefill.title, list: Boolean(prefill.list) };
	}
	if (target === 'chore') return { target, title: prefill.title };
	return { target, desc: prefill.title, amount: prefill.amountStr };
}

/** The address of the target page; no word of the text is in it. */
export function getAnnouncementPrefillHref(shareCode: string, target: Target): string {
	const page = { shopping: 'shopping', chore: 'chores', expense: 'expenses' }[target];
	return `/wg/${encodeURIComponent(shareCode)}/${page}?${HANDED_PARAM}=1`;
}
