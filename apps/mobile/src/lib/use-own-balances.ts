import { offsetShareIds } from '@/features/expenses/components/ledger/share-offset';
import { computeNetBalances } from '@/features/expenses/debt-reduction';
import { ownBalances } from '~/lib/own-balance';
import { useExpenses, useMembers } from '~/lib/queries';
import { useFlat } from '~/lib/session';

/**
 * Who owes whom, from the same input as the web app: moved-out members still count while they owe
 * or are owed. `offset` are the open shares that other expenses and payments have already balanced
 * out.
 */
export function useOwnBalances() {
	const flat = useFlat();
	const { expenses = [], payments = [] } = useExpenses().data ?? {};
	const members = useMembers().data?.members ?? [];
	const balances = computeNetBalances(expenses, members, payments);
	return {
		...ownBalances(balances, flat.memberId),
		offset: offsetShareIds(
			expenses,
			balances.map(({ cents, ...member }) => ({ ...member, balanceCents: cents })),
		),
	};
}
