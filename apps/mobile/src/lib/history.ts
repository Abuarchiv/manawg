import { toBerlinDayKey } from '@/core/utils/berlin-day';
import type { ExpensePaymentInput } from '@/features/expenses/expense-payment-input';
import type { Expense } from '@/features/expenses/expense-types';

type Entry =
	| { kind: 'expense'; key: string; at: string; expense: Expense }
	| { kind: 'payment'; key: string; at: string; payment: ExpensePaymentInput };

/**
 * The newest expenses with the payments of the same time between them, by calendar day. Payments
 * older than the last expense shown are left out with the expenses of their time.
 */
export function historyByDay(
	expenses: readonly Expense[],
	payments: readonly ExpensePaymentInput[],
	limit: number,
): { day: string; entries: Entry[] }[] {
	const shown = expenses.slice(0, limit);
	const oldest = expenses.length > limit ? Date.parse(shown.at(-1)?.occurredAt ?? '') : -Infinity;
	const entries: Entry[] = shown.map((expense) => ({
		kind: 'expense',
		key: expense.id,
		at: expense.occurredAt,
		expense,
	}));
	for (const payment of payments) {
		const at = payment.completedAt;
		if (!at || !payment.id || Date.parse(at) < oldest) continue;
		entries.push({ kind: 'payment', key: payment.id, at, payment });
	}
	entries.sort((a, b) => Date.parse(b.at) - Date.parse(a.at) || 0);

	const days = new Map<string, Entry[]>();
	for (const entry of entries) {
		const day = toBerlinDayKey(entry.at) ?? '';
		days.set(day, [...(days.get(day) ?? []), entry]);
	}
	return [...days].map(([day, list]) => ({ day, entries: list }));
}
