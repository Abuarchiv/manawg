import { LEXICONS, lexiconOrder, spelledAs } from '@/shared/i18n/lexicon';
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

type WordKind = 'units' | 'packaging' | 'connectors' | 'bareConnectors' | 'noContents';

function lists(lexicon: Lexicon, kind: WordKind, folded: string): boolean {
	return lexicon.shopping[kind].some((entry) => foldText(entry) === folded);
}

/**
 * With `container`, only the languages that know this unit or packaging word count: French "pour"
 * says nothing behind an English "bag", nor Spanish "de" behind an Italian "pacchi".
 */
function isWord(word: string, kind: WordKind, locale: Locale, container?: string): boolean {
	const folded = foldText(word, locale);
	const unit = container && foldText(container, locale);
	return (
		spelledAs(word, locale) &&
		lexiconOrder(locale).some(
			(lexicon) =>
				lists(lexicon, kind, folded) &&
				(!unit || lists(lexicon, 'units', unit) || lists(lexicon, 'packaging', unit)),
		)
	);
}

// Before one of these the packaging is the item itself: "20 Becher mit Deckel", "20 Becher (groß)".
// Lowercase only, so a name keeps its quantity: "2 pak Van Houten".
function hasNoContents(rest: string, container: string, locale: Locale): boolean {
	if (/^(?:[&+]|\([^)]*\)$)/.test(rest)) return true;
	const first = TWO_PARTS.exec(rest)?.[1] ?? rest;
	return first === first.toLowerCase() && isWord(first, 'noContents', locale, container);
}

function isWeak(word: string, locale: Locale): boolean {
	const folded = foldText(word, locale);
	return lexiconOrder(locale).some((lexicon) => lexicon.shopping.weakUnits?.includes(folded));
}

// "2 packs of oat milk", "2 kg de arroz". Lowercase only, so a brand ("De Cecco") keeps its name.
// Without a `container` the name follows a bare amount. A weak word is borrowed from another
// language, so the connector of any language may follow it: "1 brick de lait".
function withoutConnector(name: string, locale: Locale, container?: string): string {
	const kind = container ? 'connectors' : 'bareConnectors';
	// "d'eau": an elided connector is written onto the name.
	const elided = lexiconOrder(locale)
		.flatMap((lexicon) => lexicon.shopping[kind])
		.find((word) => /['’]$/.test(word) && name.startsWith(word) && name.length > word.length);
	if (elided) return name.slice(elided.length);
	const [, first, rest] = TWO_PARTS.exec(name) ?? [];
	if (!first || !rest || first !== first.toLowerCase()) return name;
	const narrowed = container && !isWeak(container, locale) ? container : undefined;
	return isWord(first, kind, locale, narrowed) ? rest : name;
}

function startsWith(rest: string, key: 'halves' | 'compounds', locale: Locale): boolean {
	const words = lexiconOrder(locale).flatMap((lexicon) => lexicon.shopping[key] ?? []);
	const pattern = new RegExp(`^${wordPattern(words.map((word) => foldText(word)))}`, 'u');
	return pattern.test(foldText(rest, locale));
}

/** A word that reads as a unit only for its own interface language, unless the text shows it. */
function isWeakHere(word: string, gap: string, after: string, locale: Locale): boolean {
	const folded = foldText(word, locale);
	const [, ...foreign] = lexiconOrder(locale);
	const own = LEXICONS[locale];
	return (
		gap !== '' &&
		!lists(own, 'units', folded) &&
		!lists(own, 'packaging', folded) &&
		foreign.some((lexicon) => lexicon.shopping.weakUnits?.includes(folded)) &&
		withoutConnector(after, locale, word) === after
	);
}

function parseLeading(value: string, locale: Locale): Parsed | null {
	const [, amount, gap = '', rest] = LEADING.exec(value) ?? [];
	// "3,5 % Milch" describes the product.
	if (!amount || !rest || rest.startsWith('%')) return null;
	const [, word, after] = TWO_PARTS.exec(rest) ?? [];
	if (after && startsWith(after, 'halves', locale)) return null;
	// "2 of 3": a choice or a share, not an amount.
	if (word && after && /^\d/.test(after) && isWord(word, 'bareConnectors', locale)) return null;
	if (
		word &&
		after &&
		!startsWith(rest, 'compounds', locale) &&
		!isWeakHere(word, gap, after, locale) &&
		(isWord(word, 'units', locale) ||
			(isWord(word, 'packaging', locale) && !hasNoContents(after, word, locale)))
	) {
		return { name: withoutConnector(after, locale, word), quantity: `${amount}${gap}${word}` };
	}
	return gap ? { name: withoutConnector(rest, locale), quantity: amount } : null;
}

function parseTrailing(value: string, locale: Locale): Parsed | null {
	const [, name, amount, word] = TRAILING.exec(value) ?? [];
	if (!name || !amount || !word) return null;
	const isUnit = isWord(word, 'units', locale);
	if (!isUnit && !isWord(word, 'packaging', locale)) return null;
	// "Müllbeutel für 35 l" names a size.
	const before = name.slice(name.lastIndexOf(' ') + 1);
	if (
		NUMBER_OR_TIMES.test(before) ||
		// A measure is known by too few languages to narrow these down: "für 2 cl".
		isWord(before, 'noContents', locale, isUnit ? undefined : word) ||
		isWord(before, 'connectors', locale, isUnit ? undefined : word)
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

// Bullets, checkboxes and list numbers in front of an entry, also several ("- [ ] Milch").
const LIST_MARK = /^\s*(?:(?:[-*–—·‣◦▪☐☑✓✔]|\[[ xX]?\]|\d{1,2}[.)](?=\s))\s*)+/;

/** One entry per line, bullet, semicolon or comma; a decimal comma does not split. */
export function splitShoppingList(text: string): string[] {
	return text
		.split(/[\n\r;•]+|(?<!\d),|,(?!\d)/)
		.map((item) => item.replace(LIST_MARK, '').trim())
		.filter(Boolean);
}
