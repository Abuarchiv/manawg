import { isoToInputDate } from '@/core/utils/local-date';
import { normalizeCurrency } from '@/core/utils/money';
import { parseValidDate } from '@/core/utils/time';
import type { Expense } from '@/features/expenses/expense-types';
import { titleKey } from '@/features/expenses/title-key';

const DAY_MS = 86_400_000;

type Saved = Pick<Expense, 'amountCents' | 'currency' | 'description' | 'occurredAt'>;

/**
 * The first expense of the list that looks like this entry: same amount and title, at most one
 * calendar day apart. `occurredOn` is the value of a date input.
 */
export function findDuplicateExpense<T extends Saved>(
	entry: Pick<Expense, 'amountCents' | 'currency' | 'description'> & { occurredOn: string },
	expenses: readonly T[],
): T | null {
	const title = titleKey(entry.description);
	if (!title) return null;
	const currency = normalizeCurrency(entry.currency);
	const day = Date.parse(entry.occurredOn);
	return (
		expenses.find(
			(expense) =>
				expense.amountCents === entry.amountCents &&
				normalizeCurrency(expense.currency) === currency &&
				parseValidDate(expense.occurredAt) !== null &&
				Math.abs(Date.parse(isoToInputDate(expense.occurredAt)) - day) <= DAY_MS &&
				titleKey(expense.description) === title,
		) ?? null
	);
}
