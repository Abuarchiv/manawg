import { computeDirectDebts, computeNetBalances } from '@/features/expenses/debt-reduction';
import { ownBalances } from '~/lib/own-balance';
import { useExpenses, useMembers } from '~/lib/queries';
import { useFlat } from '~/lib/session';

/**
 * Who owes whom, from the same input as the web app: moved-out members still count while they owe
 * or are owed. `direct` are the debts that stand between two people before they are reduced to the
 * fewest payments; only those can be reminded of.
 */
export function useOwnBalances() {
	const flat = useFlat();
	const { expenses = [], payments = [] } = useExpenses().data ?? {};
	const members = useMembers().data?.members ?? [];
	return {
		...ownBalances(computeNetBalances(expenses, members, payments), flat.memberId),
		direct: computeDirectDebts(expenses, members, payments),
	};
}
