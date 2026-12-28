import { formatAmountInput } from '@/core/utils/amount';
import { formatMoney } from '@/core/utils/money';
import { currencyDigits } from '@/core/validators/currencies';
import type { Locale } from '@/shared/i18n/locale';
import type { Message } from '@/shared/i18n/message';

/**
 * Money bounds for expense amounts, in the smallest unit of the currency. The maximum has to leave
 * room for a rent in rupiah or dong, which have no decimals.
 *
 * Shared by the zod schema (API routes) and the CSV import sanity check
 * (import-parsers.ts) so they can never drift apart. Must stay consistent
 * with the DB CHECK constraint `expenses.amount_cents > 0`.
 */
export const AMOUNT_MIN_CENTS = 1;
export const AMOUNT_MAX_CENTS = 1_000_000_000;

/** Longest expense or template description the API accepts. */
export const DESCRIPTION_MAX_LENGTH = 200;
/** Oldest expense day the API accepts, in days before today. */
export const EXPENSE_MAX_AGE_DAYS = 5 * 365;
/** Most debtor shares one expense or template may have. */
export const MAX_SPLITS = 50;
/** Longest billing interval of a recurring template. */
export const RECURRING_INTERVAL_MAX_MONTHS = 24;

export type AmountErrorReason = 'decimals' | 'tooLarge' | 'invalid';

/** Whether an amount can be saved: not empty, not zero, not above the maximum. */
export function isValidAmount(amount: number | null): amount is number {
	return amount !== null && amount >= AMOUNT_MIN_CENTS && amount <= AMOUNT_MAX_CENTS;
}

// Above the maximum, "over 0 €" would be misleading: the amount is too large, not too small.
export function amountErrorReason(
	amount: number | null,
	raw: string,
	currency: string,
): AmountErrorReason {
	const tooFine = new RegExp(`[.,]\\d{${currencyDigits(currency) + 1},}\\D*$`);
	if (amount === null && tooFine.test(raw.trim())) return 'decimals';
	return amount !== null && amount > AMOUNT_MAX_CENTS ? 'tooLarge' : 'invalid';
}

const AMOUNT_ERROR_KEYS = {
	decimals: 'expenses-form.validation.amountDecimals',
	tooLarge: 'expenses-form.validation.amountTooLarge',
	invalid: 'expenses-form.validation.amountInvalid',
} as const;

/** What the amount messages name: the bounds and an example, written in the currency. */
export function amountErrorValues(currency: string, locale: Locale) {
	const digits = currencyDigits(currency);
	return {
		digits,
		zero: formatMoney(0, currency, { locale, whole: true }),
		max: formatMoney(AMOUNT_MAX_CENTS, currency, { locale, whole: true }),
		example: formatAmountInput(digits === 0 ? 1250 : 12.5 * 10 ** digits, currency, locale),
	};
}

export function amountError(
	amount: number | null,
	raw: string,
	currency: string,
	locale: Locale,
): Message {
	return {
		key: AMOUNT_ERROR_KEYS[amountErrorReason(amount, raw, currency)],
		values: amountErrorValues(currency, locale),
	};
}

/** Picker values in order. */
export const RECURRING_INTERVAL_OPTIONS = [
	{ value: 1 },
	{ value: 2 },
	{ value: 3 },
	{ value: 6 },
	{ value: 12 },
] as const;

/** How often a template books ("monatlich", "alle 4 Monate"), as data. */
export function recurringIntervalLabel(intervalMonths: number): Message {
	const months = Math.max(1, Math.floor(intervalMonths));
	if (months === 1) return { key: 'expenses-form.intervals.monthly' };
	if (months === 3) return { key: 'expenses-form.intervals.quarterly' };
	if (months === 6) return { key: 'expenses-form.intervals.halfYearly' };
	if (months === 12) return { key: 'expenses-form.intervals.yearly' };
	return { key: 'expenses-form.intervals.everyMonths', values: { count: months } };
}
