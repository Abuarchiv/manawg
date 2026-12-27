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

/** What the ledger sorts by. */
type Dated = Pick<Expense, 'occurredAt'>;

export interface LedgerMonth<T extends Dated = Expense> {
	/** Local calendar month such as `2026-12`, or `unknown` for an unreadable date. */
	key: string;
	label: Message;
	expenses: T[];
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

/** The expenses month by month, newest first. */
export function ledgerMonths<T extends Dated>(
	expenses: readonly T[],
	{ locale, now = new Date() }: { locale: Locale; now?: Date },
): LedgerMonth<T>[] {
	const time = (expense: T) => parseValidDate(expense.occurredAt)?.getTime() ?? 0;
	const months: LedgerMonth<T>[] = [];
	// No toSorted: the engine of the native app does not have it. The sort is stable, so expenses of the same moment keep the order of the API.
	for (const expense of [...expenses].sort((a, b) => time(b) - time(a))) {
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

/** Shown without a tap. */
const NEWEST = 5;
/** Hiding fewer than these behind a tap would save nothing. */
const FEW_MORE = 3;

/**
 * The newest expenses, and the others month by month. `begun` marks a month whose newest expenses
 * are among the first ones.
 */
export function newestAndOlder<T extends Dated>(
	expenses: readonly T[],
	options: { locale: Locale; now?: Date },
): { newest: T[]; older: (LedgerMonth<T> & { begun: boolean })[] } {
	const months = ledgerMonths(expenses, options);
	if (expenses.length <= NEWEST + FEW_MORE)
		return { newest: months.flatMap((month) => month.expenses), older: [] };
	const newest: T[] = [];
	const older = months.flatMap((month) => {
		const taken = month.expenses.slice(0, NEWEST - newest.length);
		newest.push(...taken);
		const rest = month.expenses.slice(taken.length);
		return rest.length > 0 ? [{ ...month, expenses: rest, begun: taken.length > 0 }] : [];
	});
	return { newest, older };
}
