import { DEFAULT_CURRENCY } from '@/core/validators/currencies';
import type { SimplifiedDebt } from '@/features/expenses/debt-reduction';

export interface MoneyHeadline {
	/** The member pays (`true`) or gets the money. */
	iOwe: boolean;
	cents: number;
	currency: string;
	/** The debts summed up here, biggest first. */
	debts: SimplifiedDebt[];
}

export const debtKey = (debt: SimplifiedDebt): string =>
	`${debt.currency ?? DEFAULT_CURRENCY}-${debt.fromId}-${debt.toId}`;

/**
 * The one sum on the stage. A member's simplified debts all point the same way within a currency,
 * but several currencies cannot be added up: then the largest number leads and the list below
 * still names every debt.
 */
export function moneyHeadline(
	personal: readonly SimplifiedDebt[],
	currentMemberId: string,
): MoneyHeadline | null {
	const groups = new Map<string, MoneyHeadline>();
	for (const debt of personal) {
		const currency = debt.currency ?? DEFAULT_CURRENCY;
		const iOwe = debt.fromId === currentMemberId;
		const key = `${currency}-${iOwe}`;
		const group = groups.get(key) ?? { iOwe, cents: 0, currency, debts: [] };
		group.cents += debt.cents;
		group.debts.push(debt);
		groups.set(key, group);
	}
	const [headline] = [...groups.values()].sort((a, b) => b.cents - a.cents);
	if (!headline) return null;
	headline.debts.sort((a, b) => b.cents - a.cents);
	return headline;
}
