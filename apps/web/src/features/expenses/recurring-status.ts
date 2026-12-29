import { berlinDayKey } from '@/core/utils/berlin-day';
import type { MemberOption, RecurringExpense } from '@/features/expenses/expense-types';
import { dateTimeFormat } from '@/shared/i18n/intl';
import type { Locale } from '@/shared/i18n/locale';

type RecurringStatus = 'paused' | 'pausedMovedOut' | 'notBooked' | 'overdue' | 'next';

/**
 * What a row says about its next booking. The daily run pauses a template whose payer or debtor
 * moved out, and an active one with such a member is not booked until its shares are changed.
 */
export function recurringStatus(
	item: RecurringExpense,
	members: readonly Pick<MemberOption, 'id' | 'active'>[],
	now = new Date(),
): RecurringStatus {
	const involvesMovedOut = [
		item.paidByMemberId,
		...item.splits.map((split) => split.debtorMemberId),
	].some((id) => members.find((member) => member.id === id)?.active === false);
	if (item.pausedAt !== null) return involvesMovedOut ? 'pausedMovedOut' : 'paused';
	if (involvesMovedOut) return 'notBooked';
	return berlinDayKey(new Date(item.nextDueAt)) < berlinDayKey(now) ? 'overdue' : 'next';
}

/** "27. Dez."; with the year once the dates of one template are a year or more apart. */
export function recurringDay(iso: string, intervalMonths: number, locale: Locale): string {
	return dateTimeFormat(locale, {
		day: 'numeric',
		month: 'short',
		...(intervalMonths >= 12 ? { year: 'numeric' as const } : {}),
		timeZone: 'Europe/Berlin',
	}).format(new Date(iso));
}
