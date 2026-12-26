import { LEXICONS } from '@/shared/i18n/lexicon';

// Currency words of every language; neither "İ" nor "ı" is matched by the flag for "i".
const CURRENCY = new RegExp(
	String.raw`(?<!\p{L})(?:${Object.values(LEXICONS)
		.flatMap((lexicon) => lexicon.money.currencyWords)
		.join('|')
		.replace(/[iı]/g, '[iıİ]')})(?!\p{L})`,
	'giu',
);

/** A price written behind a list ("4,50 €", "3 Euro") is nothing to buy. */
function isAmount(entry: string): boolean {
	return /[\d€₺$£]/.test(entry) && !/\p{L}/u.test(entry.replace(CURRENCY, ''));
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
