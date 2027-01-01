import type { RecurringExpense, RecurringSplit } from '@/features/expenses/expense-types';
import type { RecurringFormValues } from '@/features/expenses/recurring-form-model';

const sameSplits = (a: readonly RecurringSplit[], b: readonly RecurringSplit[]) =>
	a.length === b.length &&
	a.every((split) =>
		b.some(
			(other) =>
				other.debtorMemberId === split.debtorMemberId &&
				other.amountCents === split.amountCents &&
				other.shares === split.shares,
		),
	);

/**
 * The fields of an edit that differ from the stored fixed cost. The title of a hidden member is
 * replaced on this phone, so only what the person changed may be sent. The currency is fixed.
 */
export function recurringChanges(
	stored: RecurringExpense,
	values: RecurringFormValues,
): Partial<RecurringFormValues> {
	const changes: Partial<RecurringFormValues> = {};
	if (values.description !== stored.description) changes.description = values.description;
	if (values.category !== stored.category) changes.category = values.category;
	if (values.paidByMemberId !== stored.paidByMemberId)
		changes.paidByMemberId = values.paidByMemberId;
	if (values.intervalMonths !== stored.intervalMonths)
		changes.intervalMonths = values.intervalMonths;
	if (values.nextDueAt !== stored.nextDueAt) changes.nextDueAt = values.nextDueAt;
	if (values.amountCents !== stored.amountCents) changes.amountCents = values.amountCents;
	// The server takes a new amount only together with its shares.
	if (values.amountCents !== stored.amountCents || !sameSplits(values.splits, stored.splits))
		changes.splits = values.splits;
	return changes;
}

/**
 * Weighted shares give a leftover cent to one person, and a booking may have moved it. With the
 * amount and all weights as before, the stored shares stay, so an untouched form changes nothing.
 */
export function keepShares(
	stored: RecurringExpense,
	amountCents: number | null,
	splits: RecurringSplit[],
): RecurringSplit[] {
	const same =
		amountCents === stored.amountCents &&
		splits.length === stored.splits.length &&
		splits.every(
			(split) =>
				split.shares != null &&
				stored.splits.some(
					(other) => other.debtorMemberId === split.debtorMemberId && other.shares === split.shares,
				),
		);
	return same ? stored.splits : splits;
}
