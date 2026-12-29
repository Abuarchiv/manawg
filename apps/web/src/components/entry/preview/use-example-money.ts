import { useLocale } from 'next-intl';
import { useSuggestedCurrency } from '@/components/wg/CurrencyRow';
import { formatMoney } from '@/core/utils/money';
import { DEFAULT_CURRENCY } from '@/core/validators/currencies';
import type { Locale } from '@/shared/i18n/locale';

/** What the example amounts are multiplied by to read like everyday prices; no exchange rates. */
const SCALE: Record<string, number> = {
	AUD: 1,
	BRL: 1,
	CAD: 1,
	CHF: 1,
	CZK: 10,
	DKK: 10,
	GBP: 1,
	INR: 10,
	JPY: 1,
	MXN: 10,
	NOK: 10,
	NZD: 1,
	PLN: 1,
	SEK: 10,
	TRY: 10,
	USD: 1,
	ZAR: 10,
};

/** Writes an example amount in the visitor's currency, or in euros where the figure would be odd. */
export function useExampleMoney(): (cents: number) => string {
	const locale = useLocale() as Locale;
	const suggested = useSuggestedCurrency();
	const scale = SCALE[suggested];
	return (cents) =>
		scale
			? formatMoney(cents * scale, suggested, { locale })
			: formatMoney(cents, DEFAULT_CURRENCY, { locale });
}
