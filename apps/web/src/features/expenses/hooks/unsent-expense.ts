import type { Expense } from '@/features/expenses/expense-types';

/** The id of a new expense until the server has confirmed it, so also while it waits offline. */
export const unsentId = (idempotencyKey: string) => `pending:${idempotencyKey}`;

export const isUnsent = (expense: Pick<Expense, 'id'>) => expense.id.startsWith('pending:');

/**
 * Whose turn it is for the cent that cannot be shared. The row that appears while an expense is
 * being saved must not count, or the shares would differ from the ones the form just showed.
 */
export const splitRotation = (expenses: readonly Pick<Expense, 'id'>[]) =>
	expenses.filter((expense) => !isUnsent(expense)).length;
