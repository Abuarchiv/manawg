import { calendarDayDistance } from '@/core/utils/flat-day';
import { isoToInputDate, todayAsPickedDate } from '@/core/utils/local-date';
import { normalizeCurrency } from '@/core/utils/money';
import type { Expense, RecurringExpense } from '@/features/expenses/expense-types';
import { nextRepeat } from '@/features/expenses/hooks/next-repeat';
import { isUnsent } from '@/features/expenses/hooks/unsent-expense';
import type { RecurringFormValues } from '@/features/expenses/recurring-form-model';
import { titleKey } from '@/features/expenses/title-key';

export interface RecurringCandidate {
	key: string;
	/** Bookings a month apart, up to the latest one. */
	count: number;
	values: RecurringFormValues;
}

const MIN_GAP_DAYS = 25;
const MAX_GAP_DAYS = 35;
/** After this the expense has likely stopped coming. */
const MAX_AGE_DAYS = 45;

const dayDistance = (from: string, to: Date | string, zone: string) =>
	calendarDayDistance(new Date(from), new Date(to), zone);

/** `bookings` are newest first; 5 % is measured against the latest amount. */
function chainLength(bookings: readonly Expense[], amountCents: number, zone: string): number {
	let count = 1;
	for (; count < bookings.length; count++) {
		const later = bookings[count - 1] as Expense;
		const earlier = bookings[count] as Expense;
		// A template booked it: that was no expense typed by hand.
		if (earlier.recurringExpenseId) break;
		const gap = dayDistance(earlier.occurredAt, later.occurredAt, zone);
		if (gap < MIN_GAP_DAYS || gap > MAX_GAP_DAYS) break;
		if (Math.abs(earlier.amountCents - amountCents) * 20 > amountCents) break;
	}
	return count;
}

/**
 * The one expense the viewer pays month after month without having a fixed cost for it, as the
 * values of a new template. Only a suggestion: nothing is saved.
 */
export function suggestRecurringExpense({
	expenses,
	templates,
	members,
	memberId,
	currency,
	dismissed,
	timeZone,
	now = new Date(),
}: {
	expenses: readonly Expense[];
	templates: readonly Pick<RecurringExpense, 'description'>[];
	members: readonly { id: string; active: boolean }[];
	memberId: string;
	/** The flat's: expenses from before a switch are no pattern for what comes next. */
	currency: string;
	dismissed?: ReadonlySet<string>;
	timeZone: string;
	now?: Date;
}): RecurringCandidate | null {
	const taken = new Set(templates.map((template) => titleKey(template.description)));
	const active = new Set(members.filter((member) => member.active).map((member) => member.id));
	const own = expenses
		.filter(
			(expense) =>
				expense.paidByMemberId === memberId &&
				normalizeCurrency(expense.currency) === currency &&
				!isUnsent(expense),
		)
		.sort((a, b) => Date.parse(b.occurredAt) - Date.parse(a.occurredAt));
	// Newest first, so the groups come in the order of their latest booking.
	const groups = new Map<string, Expense[]>();
	for (const expense of own) {
		const key = titleKey(expense.description);
		const group = groups.get(key);
		if (group) group.push(expense);
		else groups.set(key, [expense]);
	}

	for (const [key, bookings] of groups) {
		const latest = bookings[0] as Expense;
		if (latest.recurringExpenseId || taken.has(key) || dismissed?.has(key)) continue;
		if (dayDistance(latest.occurredAt, now, timeZone) > MAX_AGE_DAYS) continue;
		if (!latest.splits.every((split) => active.has(split.debtorMemberId))) continue;
		const count = chainLength(bookings, latest.amountCents, timeZone);
		if (count < 2) continue;
		const day = isoToInputDate(latest.occurredAt);
		return {
			key,
			count,
			values: {
				description: latest.description,
				category: latest.category,
				amountCents: latest.amountCents,
				currency,
				paidByMemberId: latest.paidByMemberId,
				intervalMonths: 1,
				nextDueAt: nextRepeat(day, 1, timeZone, todayAsPickedDate(timeZone, now)).nextDueAt,
				splits: latest.splits.map(({ debtorMemberId, amountCents }) => ({
					debtorMemberId,
					amountCents,
				})),
			},
		};
	}
	return null;
}
