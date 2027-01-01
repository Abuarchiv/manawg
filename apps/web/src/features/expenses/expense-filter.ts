import type { ExpenseCategory } from '@/features/expenses/expense-categories';
import type { Expense } from '@/features/expenses/expense-types';
import { foldText } from '@/shared/i18n/lexicon/fold';

export type ExpenseScope = 'all' | 'paid' | 'involved';

/** Narrows the loaded history by the member's role: `paid` = they paid, `involved` = they paid or carry a share. */
export function filterExpenses(
	expenses: readonly Expense[],
	scope: ExpenseScope,
	memberId: string,
): Expense[] {
	if (scope === 'all') return [...expenses];
	return expenses.filter((expense) => {
		const paid = expense.paidByMemberId === memberId;
		if (scope === 'paid') return paid;
		return paid || expense.splits.some((split) => split.debtorMemberId === memberId);
	});
}

/** Free-text search over what a row shows: description, category and who paid. Every word must match. */
export function matchesExpenseQuery(
	expense: Expense,
	query: string,
	payerName: (memberId: string) => string,
	categoryLabel: (category: ExpenseCategory) => string,
): boolean {
	const words = foldText(query).split(/\s+/).filter(Boolean);
	if (words.length === 0) return true;
	const haystack = foldText(
		`${expense.description} ${categoryLabel(expense.category)} ${payerName(expense.paidByMemberId)}`,
	);
	return words.every((word) => haystack.includes(word));
}
