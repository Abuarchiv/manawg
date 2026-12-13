import 'server-only';
import { eq } from 'drizzle-orm';
import { db, wgMembers } from '@/core/db';
import { computeBalances } from '../debts';
import { loadExpensesWithSplits } from './expense-ledger';
import { loadCompletedExpensePayments } from './expense-payments';

/** One open debt of a member, from their own perspective. */
export interface OpenBalanceDto {
	member_id: string;
	/** Null when the counterparty left the flat; clients show the shared unknown-person label. */
	name: string | null;
	amount_cents: number;
	currency: string;
	// 'owes'  → the member still owes the counterparty
	// 'owed'  → the counterparty still owes the member
	direction: 'owes' | 'owed';
}

/** The member's open pairwise balances, sorted by currency and then by amount, largest first. */
export async function loadMemberOpenBalances(
	wgId: string,
	memberId: string,
): Promise<OpenBalanceDto[]> {
	const [openExpenses, payments] = await Promise.all([
		loadExpensesWithSplits(wgId),
		loadCompletedExpensePayments(wgId),
	]);
	const balances = computeBalances(openExpenses, payments);
	const involved = balances.filter((b) => b.debtorId === memberId || b.creditorId === memberId);
	if (involved.length === 0) return [];
	const roster = await db
		.select({ id: wgMembers.id, name: wgMembers.name })
		.from(wgMembers)
		.where(eq(wgMembers.wgId, wgId));
	const nameById = new Map(roster.map((row) => [row.id, row.name]));
	const open = involved.map((pair): OpenBalanceDto => {
		const owes = pair.debtorId === memberId;
		const counterpartyId = owes ? pair.creditorId : pair.debtorId;
		return {
			member_id: counterpartyId,
			name: nameById.get(counterpartyId) ?? null,
			amount_cents: pair.amountCents,
			currency: pair.currency,
			direction: owes ? 'owes' : 'owed',
		};
	});
	return open.sort(
		(a, b) => a.currency.localeCompare(b.currency) || b.amount_cents - a.amount_cents,
	);
}
