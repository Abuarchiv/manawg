import { lexiconOrder, spelledAs } from '@/shared/i18n/lexicon';
import { foldText, wordPattern } from '@/shared/i18n/lexicon/fold';
import type { Lexicon } from '@/shared/i18n/lexicon/types';
import type { Locale } from '@/shared/i18n/locale';
import { QUANTITY_MAX } from './components/constants';

// "2 Hafermilch", "1,5 L Milch", "3x Brot": leading amount (optional unit) then the name, or name
// then amount with unit ("Mehl 500g", "Milch 2x"). Unit words of every language count, since flats
// are mixed. Names that merely start with a digit ("7Up") stay whole because a space must follow.
const LEADING = /^(\d+(?:[.,]\d+)?)(\s*)(\S.*)$/;
const TRAILING = /^(.*\S)\s+(\d+(?:[.,]\d+)?)\s*(\S+)$/;
const TWO_PARTS = /^(\S+)\s+(\S.*)$/;
const TIMES = /^[x×]$/i;
// A number or "x" before a trailing amount makes it part of a bigger expression ("6 x 0,5 l").
const NUMBER_OR_TIMES = /^(?:\d+(?:[.,]\d+)?[x×]?|[x×])$/i;

type Parsed = { name: string; quantity: string | null };

type WordKind = Exclude<keyof Lexicon['shopping'], 'preserved' | 'halves'>;

function isWord(word: string, kind: WordKind, locale: Locale): boolean {
	const folded = foldText(word, locale);
	return (
		spelledAs(word, locale) &&
		lexiconOrder(locale).some((lexicon) =>
			lexicon.shopping[kind].some((entry) => foldText(entry) === folded),
		)
	);
}

// Before one of these the packaging is the item itself: "20 Becher mit Deckel", "20 Becher (groß)".
function hasNoContents(rest: string, locale: Locale): boolean {
	if (/^(?:[&+]|\([^)]*\)$)/.test(rest)) return true;
	return isWord(TWO_PARTS.exec(rest)?.[1] ?? rest, 'noContents', locale);
}

// "2 packs of oat milk", "2 kg de arroz". Lowercase only, so a brand ("De Cecco") keeps its name.
function withoutConnector(
	name: string,
	locale: Locale,
	kind: 'connectors' | 'bareConnectors' = 'connectors',
): string {
	// "d'eau": an elided connector is written onto the name.
	const elided = lexiconOrder(locale)
		.flatMap((lexicon) => lexicon.shopping[kind])
		.find((word) => /['’]$/.test(word) && name.startsWith(word) && name.length > word.length);
	if (elided) return name.slice(elided.length);
	const [, first, rest] = TWO_PARTS.exec(name) ?? [];
	if (!first || !rest || first !== first.toLowerCase()) return name;
	return isWord(first, kind, locale) ? rest : name;
}

function startsWithHalf(rest: string, locale: Locale): boolean {
	const halves = lexiconOrder(locale).flatMap((lexicon) => lexicon.shopping.halves ?? []);
	const pattern = new RegExp(`^${wordPattern(halves.map((word) => foldText(word)))}`, 'u');
	return pattern.test(foldText(rest, locale));
}

function parseLeading(value: string, locale: Locale): Parsed | null {
	const [, amount, gap, rest] = LEADING.exec(value) ?? [];
	// "3,5 % Milch" describes the product.
	if (!amount || !rest || rest.startsWith('%')) return null;
	const [, word, after] = TWO_PARTS.exec(rest) ?? [];
	if (after && startsWithHalf(after, locale)) return null;
	if (
		word &&
		after &&
		(isWord(word, 'units', locale) ||
			(isWord(word, 'packaging', locale) && !hasNoContents(after, locale)))
	) {
		return { name: withoutConnector(after, locale), quantity: `${amount}${gap}${word}` };
	}
	return gap ? { name: withoutConnector(rest, locale, 'bareConnectors'), quantity: amount } : null;
}

function parseTrailing(value: string, locale: Locale): Parsed | null {
	const [, name, amount, word] = TRAILING.exec(value) ?? [];
	if (!name || !amount || !word) return null;
	if (!isWord(word, 'units', locale) && !isWord(word, 'packaging', locale)) return null;
	// "Müllbeutel für 35 l" names a size.
	const before = name.slice(name.lastIndexOf(' ') + 1);
	if (
		NUMBER_OR_TIMES.test(before) ||
		isWord(before, 'noContents', locale) ||
		isWord(before, 'connectors', locale)
	) {
		return null;
	}
	return { name, quantity: TIMES.test(word) ? amount : `${amount} ${word}` };
}

export function parseShoppingInput(text: string, locale: Locale): Parsed {
	const value = text.trim();
	const parsed = parseLeading(value, locale) ?? parseTrailing(value, locale);
	const quantity = parsed?.quantity?.replace(/\s+/g, ' ');
	// A digit run longer than the server limit is a name, not an amount (else 400 quantity_invalid).
	if (!parsed || !quantity || quantity.length > QUANTITY_MAX) {
		return { name: value, quantity: null };
	}
	return { name: parsed.name, quantity };
}

/** One entry per line, bullet, semicolon or comma; a decimal comma does not split. */
export function splitShoppingList(text: string): string[] {
	return text
		.split(/[\n\r;•]+|(?<!\d),|,(?!\d)/)
		.map((item) => item.replace(/^\s*[-*–—·‣◦▪]+/, '').trim())
		.filter(Boolean);
}
