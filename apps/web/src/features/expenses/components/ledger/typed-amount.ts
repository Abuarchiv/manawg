import { currencyDigits } from '@/core/validators/currencies';
import { decimalSeparator } from '@/shared/i18n/intl';
import type { Locale } from '@/shared/i18n/locale';

/**
 * What an amount field takes from the keyboard: digits and separators, and no more decimals than the
 * currency has. Without decimals both separators can only group thousands, so nothing is refused:
 * dropping the zeros of "150.000" would leave a valid 150.
 */
export function typedAmount(
	next: string,
	previous: string,
	currency: string,
	locale: Locale,
): string {
	const text = next.replace(/[^\d.,\s]/g, '').trim();
	const digits = currencyDigits(currency);
	if (digits === 0) return text;
	const tooFine = new RegExp(`[${decimalSeparator(locale)}]\\d{${digits + 1},}$`);
	return tooFine.test(text) ? previous : text;
}
