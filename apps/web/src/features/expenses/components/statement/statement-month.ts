import { normalizeCurrency } from '@/core/utils/money';
import { berlinMonthKey, shiftMonthKey } from '@/features/expenses/monthly-statement';
import { dateTimeFormat } from '@/shared/i18n/intl';
import type { Locale } from '@/shared/i18n/locale';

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

/**
 * The first month with an expense and the month the page opens with: the last finished one, which
 * the statement e-mail points to, unless the flat only started this month. Like the statement
 * itself this counts expenses in euros.
 */
export function statementMonths(
	expenses: readonly { occurredAt: string; currency: string }[],
	currentMonth: string,
): { first: string; initial: string } {
	const [first = currentMonth] = expenses
		.filter((expense) => normalizeCurrency(expense.currency) === 'EUR')
		.map((expense) => berlinMonthKey(new Date(expense.occurredAt)))
		.concat(currentMonth)
		.sort();
	return { first, initial: first < currentMonth ? shiftMonthKey(currentMonth, -1) : currentMonth };
}
