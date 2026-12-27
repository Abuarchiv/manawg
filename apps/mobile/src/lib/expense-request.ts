import { toBerlinDayKey } from '@/core/utils/berlin-day';
import { inputDateToIso } from '@/core/utils/local-date';
import { normalizeCurrency } from '@/core/utils/money';
import type { ExpenseCategory } from '@/features/expenses/expense-categories';
import { hasSettledShares } from '@/features/expenses/expense-delete-guard';
import type { Expense, ExpenseSplitShare } from '@/features/expenses/expense-types';
import { buildEqualSplits } from '@/features/expenses/split-math';
import type { IdempotentRequest } from '~/lib/idempotent';

type NewExpense = {
	description: string;
	amountCents: number;
	/** The picked category, or null while the app suggests one. */
	chosenCategory: ExpenseCategory | null;
	suggestedCategory: ExpenseCategory;
	paidByMemberId: string;
	participantIds: readonly string[];
	/** Number of loaded expenses; it moves the leftover cent on from one expense to the next. */
	rotation: number;
};

/** Equal shares, or none while nobody takes part. */
export function equalSplits(
	amountCents: number,
	participantIds: readonly string[],
	rotation: number,
) {
	return participantIds.length === 0
		? []
		: buildEqualSplits(amountCents, [...participantIds], rotation);
}

/**
 * The write for a new expense. Shares and the suggested category change when the list reloads,
 * which it does with the expense itself after a lost answer. Only what the person entered
 * identifies the request, so tapping save again never stores the expense twice.
 */
export function expenseRequest(input: NewExpense) {
	const { description, amountCents, chosenCategory, paidByMemberId, participantIds } = input;
	const body = {
		description,
		amountCents,
		currency: 'EUR',
		category: chosenCategory ?? input.suggestedCategory,
		paidByMemberId,
		splits: equalSplits(amountCents, participantIds, input.rotation),
	};
	return {
		body,
		fingerprint: JSON.stringify({
			description,
			amountCents,
			chosenCategory,
			paidByMemberId,
			participantIds: [...participantIds].sort(),
		}),
	} satisfies IdempotentRequest<unknown>;
}

type ExpenseValues = {
	description: string;
	category: ExpenseCategory;
	amountCents: number;
	/** Calendar day of the flat, as `YYYY-MM-DD`. */
	day: string;
	participantIds: readonly string[];
};

/** What the form of a stored expense starts with. */
export function expenseValues(expense: Expense): ExpenseValues {
	return {
		description: expense.description,
		category: expense.category,
		amountCents: expense.amountCents,
		day: toBerlinDayKey(expense.occurredAt),
		participantIds: expense.splits.map((split) => split.debtorMemberId),
	};
}

/**
 * Why amount and split of an expense stay as they are: someone has paid their share (`settled`),
 * or only the web app can change them (`elsewhere`), because the shares were set by hand, one
 * belongs to someone who left the flat, or the currency is not the euro.
 */
export function splitLock(
	expense: Expense,
	isActive: (memberId: string) => boolean,
): 'settled' | 'elsewhere' | null {
	if (hasSettledShares(expense)) return 'settled';
	const cents = expense.splits.map((split) => split.amountCents);
	// Equal shares differ by the leftover cent at most.
	const equal = Math.max(...cents) - Math.min(...cents) <= 1;
	const known = expense.splits.every((split) => isActive(split.debtorMemberId));
	return equal && known && normalizeCurrency(expense.currency) === 'EUR' ? null : 'elsewhere';
}

/** Equal shares for an edit; whoever carries the leftover cent keeps it while there is one. */
export function editedSplits(
	{ splits }: Expense,
	amountCents: number,
	participantIds: readonly string[],
): ExpenseSplitShare[] {
	const before = [...splits]
		.sort((a, b) => b.amountCents - a.amountCents)
		.map((split) => split.debtorMemberId);
	const kept = before.filter((id) => participantIds.includes(id));
	const added = participantIds.filter((id) => !before.includes(id));
	return equalSplits(amountCents, [...kept, ...added], 0);
}

/**
 * The fields of an edit that differ from the stored expense. The server takes a new amount only
 * together with its shares; shares nobody touched are not sent, so uneven ones stay as they are.
 */
export function expenseChanges(expense: Expense, values: ExpenseValues) {
	const before = expenseValues(expense);
	const newAmount = values.amountCents !== before.amountCents;
	const newPeople =
		values.participantIds.length !== before.participantIds.length ||
		values.participantIds.some((id) => !before.participantIds.includes(id));
	const occurredAt = values.day === before.day ? null : inputDateToIso(values.day);
	return {
		...(values.description === before.description ? {} : { description: values.description }),
		...(values.category === before.category ? {} : { category: values.category }),
		...(occurredAt ? { occurredAt } : {}),
		...(newAmount ? { amountCents: values.amountCents } : {}),
		...(newAmount || newPeople
			? { splits: editedSplits(expense, values.amountCents, values.participantIds) }
			: {}),
	};
}
