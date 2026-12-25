import type { RecurringExpense } from '@/features/expenses/expense-types';

/** Monthly load of the active fixed costs by currency, in full and for one member; yearly ones count with 1/12. */
export function monthlyLoad(
	items: readonly RecurringExpense[],
	memberId: string,
): Map<string, { totalCents: number; mineCents: number }> {
	const monthly = new Map<string, { totalCents: number; mineCents: number }>();
	for (const item of items) {
		if (item.pausedAt !== null) continue;
		const months = Math.max(1, item.intervalMonths);
		const entry = monthly.get(item.currency) ?? { totalCents: 0, mineCents: 0 };
		entry.totalCents += item.amountCents / months;
		entry.mineCents +=
			(item.splits.find((split) => split.debtorMemberId === memberId)?.amountCents ?? 0) / months;
		monthly.set(item.currency, entry);
	}
	return monthly;
}
