import { currencyDigits } from '@/core/validators/currencies';
import { decimalSeparator } from '@/shared/i18n/intl';
import type { Locale } from '@/shared/i18n/locale';

/** What an amount field takes from the keyboard: digits and separators, and no more decimals than the currency has. */
export function typedAmount(
	next: string,
	previous: string,
	currency: string,
	locale: Locale,
): string {
	const text = next.replace(/[^\d.,\s]/g, '').trim();
	const tooFine = new RegExp(`[${decimalSeparator(locale)}]\\d{${currencyDigits(currency) + 1},}$`);
	return tooFine.test(text) ? previous : text;
}
