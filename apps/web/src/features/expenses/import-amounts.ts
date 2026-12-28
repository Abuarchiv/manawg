import { currencySign } from '@/core/utils/money';
import { currencyDigits } from '@/core/validators/currencies';
import { AMOUNT_MAX_CENTS } from '@/features/expenses/expense-constants';

/** Symbols that name one currency in everyday use; "$", "¥" and "kr" name several. */
const CURRENCY_SYMBOLS: ReadonlyMap<string, string> = new Map(
	Object.entries({
		'€': 'EUR',
		'£': 'GBP',
		'₹': 'INR',
		'₺': 'TRY',
		ZŁ: 'PLN',
		'₪': 'ILS',
		'₫': 'VND',
		'₩': 'KRW',
		'฿': 'THB',
		'₱': 'PHP',
		'₴': 'UAH',
	}),
);

/** The code a currency cell names; an empty one means the flat's currency. The code may be unknown. */
export function rowCurrency(raw: string, flatCurrency: string): string {
	const value = raw.trim().toUpperCase();
	return CURRENCY_SYMBOLS.get(value) ?? (value || flatCurrency);
}

const markerPatterns = new Map<string, RegExp>();

/** The row's own code and sign as they stand beside amounts; another currency's stay and fail. */
function currencyMarkers(currency: string): RegExp {
	let pattern = markerPatterns.get(currency);
	if (!pattern) {
		const names = [currency, currencySign(currency, 'en').sign, currencySign(currency, 'de').sign];
		const escaped = [...new Set(names)].map((name) => name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
		pattern = new RegExp(escaped.join('|'), 'gi');
		markerPatterns.set(currency, pattern);
	}
	return pattern;
}

/** The cell as "-1234.5", whatever its separators; null when it is no amount of this currency. */
function normalizeAmount(raw: string, currency: string): string | null {
	let normalized = raw.replace(currencyMarkers(currency), '').replace(/\s/g, '');
	const lastComma = normalized.lastIndexOf(',');
	const lastDot = normalized.lastIndexOf('.');
	const threeDecimals = currencyDigits(currency) === 3;
	if (lastComma > -1 && lastDot > -1) {
		// Whichever separator comes last is the decimal mark.
		normalized =
			lastComma > lastDot
				? normalized.replace(/\./g, '').replace(',', '.')
				: normalized.replace(/,/g, '');
	} else if (lastComma > -1) {
		// A lone comma is a decimal mark ("12,5" = 12,50 €) unless it only
		// ever separates 3-digit groups ("1,234" / "1,234,567").
		const grouped = /^-?[1-9]\d{0,2}(?:,\d{3})+$/.test(normalized);
		// With three decimals "12,500" reads as 12.5 as well as 12500; neither is safe to book.
		if (grouped && threeDecimals && normalized.indexOf(',') === lastComma) return null;
		normalized = grouped ? normalized.replace(/,/g, '') : normalized.replace(',', '.');
	} else if (
		/^-?[1-9]\d{0,2}(?:\.\d{3})+$/.test(normalized) &&
		// A single point before three digits is the decimal mark where there are three decimals.
		!(threeDecimals && normalized.indexOf('.') === lastDot)
	) {
		normalized = normalized.replace(/\./g, '');
	}
	return /^-?\d+(?:\.\d+)?$/.test(normalized) ? normalized : null;
}

/** An amount cell in the smallest unit of its currency: cents, whole yen, thousandths of a dinar. */
export function parseAmountToCents(raw: string, currency: string): number | null {
	const normalized = normalizeAmount(raw, currency);
	if (normalized === null) return null;
	const digits = currencyDigits(currency);
	const [whole = '', fraction = ''] = normalized.split('.');
	// Never round money away: "1.234" € or "1000.50" ¥ would silently change.
	if (fraction.length > Math.max(digits, 2) || /[1-9]/.test(fraction.slice(digits))) return null;
	const amount = Number(`${whole}${fraction.slice(0, digits).padEnd(digits, '0')}`) || 0;
	return Math.abs(amount) <= AMOUNT_MAX_CENTS ? amount : null;
}

/**
 * A person's share or balance in smallest units. Currencies without decimals keep the fraction,
 * because other apps divide a yen or forint in two decimals.
 */
export function parseShareUnits(raw: string, currency: string): number | null {
	const amount = parseAmountToCents(raw, currency);
	if (amount !== null || currencyDigits(currency) !== 0) return amount;
	const normalized = normalizeAmount(raw, currency);
	const fine = normalized === null ? Number.NaN : Number(normalized);
	return Math.abs(fine) <= AMOUNT_MAX_CENTS ? fine : null;
}
