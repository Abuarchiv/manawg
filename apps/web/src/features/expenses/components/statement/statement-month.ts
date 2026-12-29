import { monthKeyOf, shiftMonthKey } from '@/features/expenses/monthly-statement';
import { dateTimeFormat } from '@/shared/i18n/intl';
import { intlTag, type Locale } from '@/shared/i18n/locale';

/** "November 2026", or only the month with `parts`, for a YYYY-MM key. */
export function monthTitle(
	monthKey: string,
	locale: Locale,
	parts: Intl.DateTimeFormatOptions = { month: 'long', year: 'numeric' },
): string {
	const [year, month] = monthKey.split('-').map(Number);
	return dateTimeFormat(locale, { ...parts, timeZone: 'UTC' }).format(
		new Date(Date.UTC(year ?? 0, (month ?? 1) - 1, 1)),
	);
}

/** The heading of one currency's figures: "Schweizer Franken (CHF)". */
export function currencyTitle(currency: string, locale: Locale): string {
	const names = new Intl.DisplayNames(intlTag(locale), { type: 'currency' });
	const name = names.of(currency) ?? currency;
	return `${name.charAt(0).toLocaleUpperCase(intlTag(locale))}${name.slice(1)} (${currency})`;
}

/**
 * The first month with an expense and the month the page opens with: the last finished one, which
 * the statement e-mail points to, unless the flat only started this month.
 */
export function statementMonths(
	expenses: readonly { occurredAt: string }[],
	currentMonth: string,
	zone: string,
): { first: string; initial: string } {
	const [first = currentMonth] = expenses
		.map((expense) => monthKeyOf(new Date(expense.occurredAt), zone))
		.concat(currentMonth)
		.sort();
	return { first, initial: first < currentMonth ? shiftMonthKey(currentMonth, -1) : currentMonth };
}
