import { normalizeCurrency } from '@/core/utils/money';
import type { Expense } from '@/features/expenses/expense-types';

interface NetBalance {
	memberId: string;
	currency: string;
	balanceCents: number;
}

/**
 * The open shares that other expenses and payments have already balanced out, wholly or in part.
 * The same rule as on the server, which refuses to mark such a share as paid: it must fit into
 * what the debtor still owes in total and into what the payer still gets.
 */
export function offsetShareIds(
	expenses: readonly Pick<Expense, 'paidByMemberId' | 'currency' | 'splits'>[],
	balances: readonly NetBalance[],
): Set<string> {
	const net = new Map(balances.map((b) => [`${b.currency}:${b.memberId}`, b.balanceCents]));
	const ids = new Set<string>();
	for (const { paidByMemberId, currency, splits } of expenses) {
		const netOf = (memberId: string) => net.get(`${normalizeCurrency(currency)}:${memberId}`) ?? 0;
		for (const { id, debtorMemberId, amountCents, settledAt } of splits) {
			if (settledAt !== null || amountCents === 0 || debtorMemberId === paidByMemberId) continue;
			if (amountCents > -netOf(debtorMemberId) || amountCents > netOf(paidByMemberId)) ids.add(id);
		}
	}
	return ids;
}
