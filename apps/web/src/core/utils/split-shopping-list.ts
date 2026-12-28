import { SUPPORTED_CURRENCIES } from '@/core/validators/currencies';
import { LEXICONS } from '@/shared/i18n/lexicon';
import { allCurrencyWords, markPattern } from '@/shared/lib/currency-words';

// Currency words of every language.
const WORDS = new RegExp(
	String.raw`(?<!\p{L})${markPattern(allCurrencyWords(Object.values(LEXICONS)))}(?!\p{L})`,
	'giu',
);
// In capitals only: "gel", "pen" and "top" are things to buy.
const CODES = new RegExp(
	String.raw`(?<!\p{L})(?:${SUPPORTED_CURRENCIES.join('|')})(?!\p{L})`,
	'gu',
);

/** A price written behind a list ("4,50 €", "3 Euro", "CHF 5") is nothing to buy. */
function isAmount(entry: string): boolean {
	return /[\d\p{Sc}]/u.test(entry) && !/\p{L}/u.test(entry.replace(CODES, '').replace(WORDS, ''));
}

// Bullets, checkboxes and list numbers in front of an entry, also several ("- [ ] Milch").
const LIST_MARK = /^\s*(?:(?:[-*–—·‣◦▪☐☑✓✔]|\[[ xX]?\]|\d{1,2}[.)](?=\s))\s*)+/;

/** One entry per line, bullet, semicolon or comma; a decimal comma does not split. */
export function splitShoppingList(text: string): string[] {
	return text
		.split(/[\n\r;•]+|(?<!\d),|,(?!\d)/)
		.map((item) => item.replace(LIST_MARK, '').trim())
		.filter((item) => item && !isAmount(item));
}
