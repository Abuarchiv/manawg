import 'server-only';
import { eq } from 'drizzle-orm';
import { db, wgMembers } from '@/core/db';
import { normalizeCurrency } from '@/core/utils/money';
import { buildSettlementSummary } from '../debt-reduction';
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

/**
 * The payments the app shows that involve the member, set off across the whole WG, sorted by
 * currency and then by amount, largest first. Moved-out members stay in the roster: they still owe.
 */
export async function loadMemberOpenBalances(
	wgId: string,
	memberId: string,
): Promise<OpenBalanceDto[]> {
	const [openExpenses, payments, roster] = await Promise.all([
		loadExpensesWithSplits(wgId),
		loadCompletedExpensePayments(wgId),
		db
			.select({ id: wgMembers.id, name: wgMembers.name, color: wgMembers.color })
			.from(wgMembers)
			.where(eq(wgMembers.wgId, wgId)),
	]);
	const open = buildSettlementSummary(openExpenses, roster, payments)
		.simplified.filter((debt) => debt.fromId === memberId || debt.toId === memberId)
		.map((debt): OpenBalanceDto => {
			const owes = debt.fromId === memberId;
			return {
				member_id: owes ? debt.toId : debt.fromId,
				name: owes ? debt.toName : debt.fromName,
				amount_cents: debt.cents,
				currency: normalizeCurrency(debt.currency),
				direction: owes ? 'owes' : 'owed',
			};
		});
	return open.sort(
		(a, b) => a.currency.localeCompare(b.currency) || b.amount_cents - a.amount_cents,
	);
}
