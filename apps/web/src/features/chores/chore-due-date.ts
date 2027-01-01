import { dayKeyOf, instantAtWallTimeOrAfterGap, wallMinutes } from '@/core/utils/flat-day';
import { parseValidDate } from '@/core/utils/time';
import { computeNextDueAt } from '@/features/chores/chore-recurrence';
import type { RecurrenceType } from '@/features/chores/components/chore-types';

const DAY_KEY = /^\d{4}-\d{2}-\d{2}$/;
/** Noon keeps a freshly chosen day away from midnight and DST gaps. */
const DEFAULT_DUE_MINUTES = 12 * 60;

/**
 * ISO instant for a day picked in a date input. The wall time stays that of `previousDueAt`
 * (editing keeps a chore's usual hour), or noon for a new chore. Null for an invalid day.
 */
export function dueAtForDay(dayKey: string, zone: string, previousDueAt?: string): string | null {
	if (!DAY_KEY.test(dayKey)) return null;
	const previous = previousDueAt ? parseValidDate(previousDueAt) : null;
	const minutes = previous ? wallMinutes(previous, zone) : DEFAULT_DUE_MINUTES;
	const instant = instantAtWallTimeOrAfterGap(dayKey, minutes, zone);
	return instant?.toISOString() ?? null;
}

/** Day of a stored due date for a date input; empty when the date is unusable. */
export function dueDayKey(iso: string, zone: string): string {
	const date = parseValidDate(iso);
	return date ? dayKeyOf(date, zone) : '';
}

/** When the chore in a form falls due: on the picked day, else one interval from now. */
export function formDueAt(
	form: { dueDay: string; interval: number; recurrenceType: RecurrenceType },
	zone: string,
	now = new Date(),
): Date {
	const picked = parseValidDate(dueAtForDay(form.dueDay, zone) ?? '');
	return picked ?? computeNextDueAt(now, form.interval, now, zone, form.recurrenceType);
}
