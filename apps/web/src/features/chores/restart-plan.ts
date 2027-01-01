import { dueAtForDay } from '@/features/chores/chore-due-date';
import { calendarDayDistance } from '@/features/chores/chore-status';
import type { Chore } from '@/features/chores/components/chore-types';
import { dayFromToday, SPREAD_DAYS } from '@/features/chores/starter-plan';

/** From this many chores that have waited this long, the plan offers to start again. */
const STALE_CHORES = 3;
const STALE_DAYS = 7;
const DAYS_PER_MONTH = 30;

type RestartableChore = Pick<
	Chore,
	'id' | 'nextDueAt' | 'intervalDays' | 'recurrenceType' | 'scheduleMode' | 'unsent'
>;

const cycleDays = (chore: RestartableChore) =>
	chore.intervalDays * (chore.recurrenceType === 'months' ? DAYS_PER_MONTH : 1);

/** Daily and floating chores can go to any day; the others keep theirs, so a new date would move it. */
const keepsDay = (chore: RestartableChore) =>
	chore.scheduleMode === 'fixed' &&
	!(chore.recurrenceType !== 'months' && chore.intervalDays === 1);

/**
 * New dates for everything overdue once enough has been lying for a week: from today, one per day
 * and round the week again, the most frequent chores first. Each keeps its time of day. Chores
 * on a fixed day stay out: a new date would move that day for good. Null while there is nothing to
 * offer.
 */
export function planRestart<T extends RestartableChore>(
	chores: T[],
	zone: string,
	now = new Date(),
): { chore: T; nextDueAt: string }[] | null {
	const late = (chore: T) => -(calendarDayDistance(chore.nextDueAt, now.getTime(), zone) ?? 0);
	const overdue = chores.filter((chore) => !chore.unsent && !keepsDay(chore) && late(chore) > 0);
	if (overdue.filter((chore) => late(chore) >= STALE_DAYS).length < STALE_CHORES) return null;
	return overdue
		.sort((a, b) => cycleDays(a) - cycleDays(b) || a.nextDueAt.localeCompare(b.nextDueAt))
		.map((chore, index) => ({
			chore,
			nextDueAt:
				dueAtForDay(dayFromToday(index % SPREAD_DAYS, now, zone), zone, chore.nextDueAt) ??
				now.toISOString(),
		}));
}
