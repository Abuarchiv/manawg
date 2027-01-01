import { MS_PER_DAY } from '@/core/utils/time';
import { DEFAULT_CURRENCY } from '@/core/validators/currencies';
import { buildSettlementSummary } from './debt-reduction';
import { computeOldestDebtAges, type DebtExpenseInput } from './debts';
import type { ExpenseCategory } from './expense-categories';
import type { ExpensePaymentInput } from './expense-payment-input';

/**
 * A payment that settles the flat: the amount the money page and the statement show and the
 * reminder names.
 */
export interface ReminderRow {
	debtorId: string;
	creditorId: string;
	currency: string;
	amountCents: number;
	/** Of the oldest unsettled share between the two; 0 when there is none, or only from today. */
	oldestAge: number;
	/** When that share was spent; null when nothing between the two is unsettled. */
	since: string | null;
}

/** The open payments of the flat, largest first. */
export function reminderRows(
	expenses: DebtExpenseInput[],
	members: ReadonlyArray<{ id: string; name: string; color?: string | null }>,
	payments: readonly ExpensePaymentInput[],
	now = new Date(),
): ReminderRow[] {
	const roster = members.map(({ id, name, color }) => ({ id, name, color: color ?? null }));
	const debts = buildSettlementSummary(expenses, roster, payments).simplified.map((debt) => ({
		debtorId: debt.fromId,
		creditorId: debt.toId,
		currency: debt.currency ?? DEFAULT_CURRENCY,
		amountCents: debt.cents,
	}));
	const ages = computeOldestDebtAges(debts, expenses, now, payments);
	return debts
		.map((debt, index) => {
			const oldestAge = ages[index] ?? 0;
			const [since = null] = expenses
				.filter(
					({ occurredAt, paidByMemberId, currency, splits }) =>
						paidByMemberId === debt.creditorId &&
						currency === debt.currency &&
						splits.some((split) => split.debtorMemberId === debt.debtorId && !split.settledAt) &&
						// A payment may already cover older ones.
						now.getTime() - Date.parse(occurredAt) < (oldestAge + 1) * MS_PER_DAY,
				)
				.map(({ occurredAt }) => occurredAt)
				.sort();
			return { ...debt, oldestAge, since };
		})
		.sort((a, b) => b.amountCents - a.amountCents);
}

export interface ReminderReason {
	/** The debtor's open expenses behind the debt, the largest share first. */
	items: { id: string; description: string; category: ExpenseCategory; cents: number }[];
	/**
	 * Where the amount comes from: exactly these expenses, these and others that were set off
	 * against them, or only from setting off, when the creditor paid none of them.
	 */
	kind: 'direct' | 'mixed' | 'netted';
}

/**
 * What an open debt is for, from the shares of the debtor that nobody has settled yet. Payments to
 * the creditor cover the oldest of them first, as for the age of the debt.
 */
export function reminderReason(
	debt: Pick<ReminderRow, 'debtorId' | 'creditorId' | 'currency' | 'amountCents'>,
	expenses: readonly {
		id: string;
		paidByMemberId: string;
		currency: string;
		description: string;
		category: ExpenseCategory;
		occurredAt: string;
		splits: readonly { debtorMemberId: string; amountCents: number; settledAt: string | null }[];
	}[],
	payments: readonly ExpensePaymentInput[] = [],
): ReminderReason {
	const open = expenses
		.filter(
			(expense) => expense.paidByMemberId !== debt.debtorId && expense.currency === debt.currency,
		)
		.flatMap(({ id, description, category, occurredAt, paidByMemberId, splits }) =>
			splits
				.filter((split) => split.debtorMemberId === debt.debtorId && split.settledAt === null)
				.map(({ amountCents: cents }) => ({
					id,
					description,
					category,
					occurredAt,
					paidByMemberId,
					cents,
				})),
		)
		.filter(({ cents }) => cents > 0)
		.sort((a, b) => b.cents - a.cents);
	let paid = payments
		.filter(
			({ fromMemberId, toMemberId, currency }) =>
				fromMemberId === debt.debtorId &&
				toMemberId === debt.creditorId &&
				currency === debt.currency,
		)
		.reduce((sum, { amountCents }) => sum + amountCents, 0);
	const owed = open.filter((item) => item.paidByMemberId === debt.creditorId);
	const covered = new Set<(typeof open)[number]>();
	for (const item of owed.toSorted((a, b) => a.occurredAt.localeCompare(b.occurredAt))) {
		if (paid < item.cents) break;
		paid -= item.cents;
		covered.add(item);
	}
	const direct = owed.filter((item) => !covered.has(item));
	const directCents = direct.reduce((sum, { cents }) => sum + cents, 0);
	return {
		items: direct.length > 0 ? direct : open.filter((item) => !covered.has(item)),
		kind: direct.length === 0 ? 'netted' : directCents === debt.amountCents ? 'direct' : 'mixed',
	};
}
