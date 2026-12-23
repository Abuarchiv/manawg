import type { ExpenseCategory } from '@/features/expenses/expense-categories';
import { matchesExpenseQuery } from '@/features/expenses/expense-filter';
import type { Expense } from '@/features/expenses/expense-types';

/** "38,64", "38.64", "38,6" and "38" find 38,64 €. */
function isAmount(word: string, amountCents: number): boolean {
	const typed = /^(\d+)(?:[.,](\d{0,2}))?€?$/.exec(word.replace(/[.,](?=\d{3}(?!\d))/g, ''));
	if (!typed) return word === '€';
	const cents = String(amountCents % 100).padStart(2, '0');
	return Number(typed[1]) === Math.floor(amountCents / 100) && cents.startsWith(typed[2] ?? '');
}

/** Every word has to match what the row shows: its text, or the amount. */
export function matchesLedgerQuery(
	expense: Expense,
	query: string,
	payerName: (memberId: string) => string,
	categoryLabel: (category: ExpenseCategory) => string,
): boolean {
	const words = query.split(/\s+/).filter((word) => !isAmount(word, expense.amountCents));
	return matchesExpenseQuery(expense, words.join(' '), payerName, categoryLabel);
}
