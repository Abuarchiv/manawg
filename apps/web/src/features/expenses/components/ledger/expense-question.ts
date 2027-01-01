import { normalizeCurrency } from '@/core/utils/money';
import type { ExpensePaymentInput } from '@/features/expenses/expense-payment-input';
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

/**
 * What the debtor has paid the payer since the expense was entered. A payment counts against the
 * whole debt and leaves the share open, so marking it as paid as well may count the money twice.
 */
export function paidSince(
	question: ExpenseQuestion,
	payments: readonly ExpensePaymentInput[],
): number {
	if (question.kind !== 'settle' || question.split.settledAt !== null) return 0;
	const { expense, split } = question;
	return payments
		.filter(
			(payment) =>
				payment.fromMemberId === split.debtorMemberId &&
				payment.toMemberId === expense.paidByMemberId &&
				normalizeCurrency(payment.currency) === normalizeCurrency(expense.currency) &&
				Date.parse(payment.completedAt ?? '') > Date.parse(expense.createdAt),
		)
		.reduce((sum, payment) => sum + payment.amountCents, 0);
}
