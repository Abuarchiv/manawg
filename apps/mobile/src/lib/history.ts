import type { ExpensePaymentInput } from '@/features/expenses/expense-payment-input';
import type { Expense } from '@/features/expenses/expense-types';

type Entry =
	| { kind: 'expense'; key: string; at: string; expense: Expense }
	| { kind: 'payment'; key: string; at: string; payment: ExpensePaymentInput };

/**
 * The newest expenses with the payments of the same time between them. Payments older than the
 * last expense shown are left out with the expenses of their time.
 */
export function recentHistory(
	expenses: readonly Expense[],
	payments: readonly ExpensePaymentInput[],
	limit: number,
): Entry[] {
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
	return entries.sort((a, b) => Date.parse(b.at) - Date.parse(a.at) || 0);
}
