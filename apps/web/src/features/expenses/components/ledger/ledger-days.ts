import { todayInputValue } from '@/core/utils/local-date';
import { parseValidDate } from '@/core/utils/time';
import type { ExpensePaymentInput } from '@/features/expenses/expense-payment-input';
import type { Expense } from '@/features/expenses/expense-types';
import { dateTimeFormat } from '@/shared/i18n/intl';
import type { Locale } from '@/shared/i18n/locale';
import type { Message } from '@/shared/i18n/message';

/** A recorded payment that the API gave an id; only those can be opened and reversed. */
export type LedgerPayment = ExpensePaymentInput & { id: string };

/** The payments that can be opened, newest first. */
export function recordedPayments(payments: readonly ExpensePaymentInput[]): LedgerPayment[] {
	return payments
		.flatMap((payment) =>
			payment.id && payment.completedAt ? [{ ...payment, id: payment.id }] : [],
		)
		.toSorted((a, b) => (b.completedAt ?? '').localeCompare(a.completedAt ?? ''));
}

export interface LedgerMonth {
	/** Local calendar month such as `2026-12`, or `unknown` for an unreadable date. */
	key: string;
	label: Message;
	expenses: Expense[];
}

// Spanish weekdays and months are lower case, but these stand alone.
const capitalised = (text: string, locale: Locale) =>
	text.charAt(0).toLocaleUpperCase(locale) + text.slice(1);

/**
 * Name of a day: today, yesterday, else the date; the year only when it is another one. Short for
 * the line of a row, otherwise with the weekday.
 */
export function dayLabel(date: Date, now: Date, locale: Locale, short = false): Message {
	const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
	const day = todayInputValue(date);
	if (day === todayInputValue(now)) return { key: 'expenses.history.today' };
	if (day === todayInputValue(yesterday)) return { key: 'expenses.history.yesterday' };
	const format = dateTimeFormat(locale, {
		...(short ? {} : { weekday: 'long' as const }),
		day: 'numeric',
		month: short ? 'short' : 'long',
		...(date.getFullYear() === now.getFullYear() ? {} : { year: 'numeric' as const }),
	});
	return { key: 'common.time.date', values: { date: capitalised(format.format(date), locale) } };
}

/** So many expenses share one large picture; a run of fewer than the minimum gets none. */
const POSTER_RUN = 6;
const POSTER_MIN = 4;

/**
 * The expenses that are shown as a large picture: the largest of every six or so. Counted from the
 * start of the month, so a new expense does not move the pictures further down.
 */
export function posterIds(months: readonly LedgerMonth[]): ReadonlySet<string> {
	const ids = new Set<string>();
	for (const month of months) {
		const oldestFirst = month.expenses.toReversed();
		for (let start = 0; oldestFirst.length - start >= POSTER_MIN; start += POSTER_RUN) {
			const isLast = oldestFirst.length - start - POSTER_RUN < POSTER_MIN;
			const [largest] = oldestFirst
				.slice(start, isLast ? undefined : start + POSTER_RUN)
				.toSorted((a, b) => b.amountCents - a.amountCents);
			if (largest) ids.add(largest.id);
		}
	}
	return ids;
}

/** The expenses month by month, newest first. */
export function ledgerMonths(
	expenses: readonly Expense[],
	{ locale, now = new Date() }: { locale: Locale; now?: Date },
): LedgerMonth[] {
	const time = (expense: Expense) => parseValidDate(expense.occurredAt)?.getTime() ?? 0;
	const months: LedgerMonth[] = [];
	// The sort is stable, so expenses of the same moment keep the order of the API.
	for (const expense of expenses.toSorted((a, b) => time(b) - time(a))) {
		const date = parseValidDate(expense.occurredAt);
		const key = date ? todayInputValue(date).slice(0, 7) : 'unknown';
		const current = months.at(-1);
		if (current?.key === key) {
			current.expenses.push(expense);
			continue;
		}
		const format = dateTimeFormat(locale, {
			month: 'long',
			...(date?.getFullYear() === now.getFullYear() ? {} : { year: 'numeric' as const }),
		});
		months.push({
			key,
			label: date
				? { key: 'common.time.date', values: { date: capitalised(format.format(date), locale) } }
				: { key: 'expenses.history.unknownDate' },
			expenses: [expense],
		});
	}
	return months;
}
