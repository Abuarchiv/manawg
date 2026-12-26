import { normalizeCurrency } from '@/core/utils/money';
import { simplifyDebts } from '@/features/expenses/debt-reduction';

/**
 * What the signed-in person gets and owes, from the same payments the settle list shows. One entry
 * per currency; `parts` says from or to whom.
 */
export function ownBalances(balances: Parameters<typeof simplifyDebts>[0], memberId: string) {
	const debts = simplifyDebts(balances);
	const currencies = [...new Set(debts.map((debt) => debt.currency))];
	const own = currencies.flatMap((currency) => {
		const parts = debts
			.filter((debt) => debt.currency === currency)
			.filter((debt) => debt.fromId === memberId || debt.toId === memberId)
			.map((debt) => ({
				id: debt.fromId === memberId ? debt.toId : debt.fromId,
				name: debt.fromId === memberId ? debt.toName : debt.fromName,
				cents: debt.cents,
			}));
		if (parts.length === 0) return [];
		// Reduced debts never leave one person both owing and being owed in a currency.
		const owed = debts.some((debt) => debt.currency === currency && debt.toId === memberId);
		const cents = parts.reduce((sum, part) => sum + part.cents, 0);
		return [{ currency: normalizeCurrency(currency), owed, parts, cents }];
	});
	const others = debts.filter((debt) => debt.fromId !== memberId && debt.toId !== memberId);
	return { own, others };
}
