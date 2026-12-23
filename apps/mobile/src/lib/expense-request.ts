import type { ExpenseCategory } from '@/features/expenses/expense-categories';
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
