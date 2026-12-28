import { currencySign } from '@/core/utils/money';
import { lexiconOrder } from '@/shared/i18n/lexicon';
import type { Locale } from '@/shared/i18n/locale';

/** What an amount of this currency is written with in a text: its code, sign and words. */
export function currencyMarks(currency: string, locale: Locale): string[] {
	const { sign } = currencySign(currency, locale);
	const words = lexiconOrder(locale).flatMap(({ money }) => money.currencyWords[currency] ?? []);
	// The kyat and kina sign is a "K", which in "5k" means thousands.
	const marks = [currency, ...(sign === 'K' ? [] : [sign]), ...words];
	return [...new Set(marks.map((mark) => mark.toLowerCase()))];
}
