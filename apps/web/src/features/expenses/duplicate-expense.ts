import { isoToInputDate } from '@/core/utils/local-date';
import { normalizeCurrency } from '@/core/utils/money';
import { parseValidDate } from '@/core/utils/time';
import type { Expense } from '@/features/expenses/expense-types';
import { titleKey } from '@/features/expenses/title-key';

const DAY_MS = 86_400_000;
/** What title and payer share of the two lines of the hint on a 320px phone. */
const HINT_ROOM = 18;
const TITLE_MIN = 12;
const graphemes = new Intl.Segmenter(undefined, { granularity: 'grapheme' });

const split = (text: string) => Array.from(graphemes.segment(text), (part) => part.segment);

/** A title short enough to leave room for the payer in the hint: the longer the name, the shorter. */
export function shortTitle(title: string, payer: string): string {
	const max = Math.max(TITLE_MIN, HINT_ROOM - split(payer).length);
	const parts = split(title);
	if (parts.length <= max) return title;
	return `${parts
		.slice(0, max - 1)
		.join('')
		.trimEnd()}…`;
}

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
