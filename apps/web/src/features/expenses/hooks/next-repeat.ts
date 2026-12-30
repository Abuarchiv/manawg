import { inputDateToIso, todayAsPickedDate } from '@/core/utils/local-date';
import { addMonths } from '@/core/utils/time';
import { RECURRING_INTERVAL_MAX_MONTHS } from '@/features/expenses/expense-constants';

/**
 * When an expense that repeats is due next: on the same day of the month as the expense, always
 * after today. The months between an older expense and today are not booked on their own.
 */
export function nextRepeat(
	day: string,
	intervalMonths: number,
	zone: string,
	today = todayAsPickedDate(zone),
): { nextDueAt: string; anchorAt: string } {
	const start = new Date(inputDateToIso(day, zone) ?? today);
	// From the start each time, so the 31st comes back after a shorter month.
	const dueAfter = (months: number) => addMonths(start, months).toISOString();
	let months = intervalMonths;
	// By day: noon lies an hour apart in summer and winter.
	while (dueAfter(months).slice(0, 10) <= today.toISOString().slice(0, 10)) {
		months += intervalMonths;
	}
	const nextDueAt = dueAfter(months);
	// The server takes a start day no further back than the longest interval.
	const recent = months <= RECURRING_INTERVAL_MAX_MONTHS;
	return { nextDueAt, anchorAt: recent ? start.toISOString() : nextDueAt };
}
