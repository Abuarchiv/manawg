import type { Expense, ExpenseSplit } from '@/features/expenses/expense-types';

export type ExpenseQuestion =
	| { kind: 'delete'; expense: Expense }
	| { kind: 'settle'; expense: Expense; split: ExpenseSplit };

/**
 * The question with the share as it is now. An edit by the payer replaces the shares while the
 * dialog is open; without an open question left, it closes.
 */
export function followShare(
	question: ExpenseQuestion | null,
	expenses: readonly Expense[],
): ExpenseQuestion | null {
	if (question?.kind !== 'settle') return question;
	const expense = expenses.find(({ id }) => id === question.expense.id);
	const split = expense?.splits.find(
		({ debtorMemberId }) => debtorMemberId === question.split.debtorMemberId,
	);
	if (!expense || !split) return null;
	const sameState = (split.settledAt === null) === (question.split.settledAt === null);
	return sameState ? { kind: 'settle', expense, split } : null;
}
