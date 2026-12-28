import { computeNetBalances } from './debt-reduction';
import type { ExpensePaymentInput } from './expense-payment-input';

const MIN_EXPENSES = 3;
/** Nobody is clearly behind below this difference to the next person: 10 euros, but little in dong. */
const CLEAR_GAP_CENTS = 1000;

/**
 * The flatmate whose balance in the flat's currency is clearly the lowest, or null. The balance is
 * what they paid minus their shares, after recorded payments.
 */
export function furthestBehind(
	expenses: Parameters<typeof computeNetBalances>[0],
	members: ReadonlyArray<{ id: string; name: string; active: boolean }>,
	currency: string,
	payments: readonly ExpensePaymentInput[] = [],
): { memberId: string; name: string } | null {
	if (expenses.length < MIN_EXPENSES) return null;
	const living = new Set(members.filter((member) => member.active).map((member) => member.id));
	const [lowest, next] = computeNetBalances(
		expenses,
		members.map(({ id, name }) => ({ id, name, color: null })),
		payments,
	)
		.filter((balance) => balance.currency === currency && living.has(balance.memberId))
		.sort((a, b) => a.cents - b.cents);
	if (!lowest || !next || lowest.cents >= 0 || next.cents - lowest.cents < CLEAR_GAP_CENTS) {
		return null;
	}
	return { memberId: lowest.memberId, name: lowest.memberName };
}
