import { berlinDayKey } from '@/core/utils/berlin-day';
import { MS_PER_DAY } from '@/core/utils/time';
import { dueDayKey } from '@/features/chores/chore-due-date';

/** One day of the week strip: what falls due and what was last done on it. */
export interface PlanDay<T> {
	key: string;
	due: T[];
	done: T[];
}

/** This week and the next. */
const WEEKS = [0, 1];
const WEEKDAYS = [0, 1, 2, 3, 4, 5, 6];

const noon = (dayKey: string) => Date.parse(`${dayKey}T12:00:00Z`);
const shiftDay = (dayKey: string, days: number) =>
	new Date(noon(dayKey) + days * MS_PER_DAY).toISOString().slice(0, 10);

/** 0 for Monday to 6 for Sunday. */
export const weekdayIndex = (dayKey: string) => (new Date(noon(dayKey)).getUTCDay() + 6) % 7;

/** The Monday-to-Sunday weeks of the plan, on Berlin days. */
export function planWeeks<T extends { nextDueAt: string; lastCompletedAt: string | null }>(
	chores: T[],
	now = Date.now(),
): PlanDay<T>[][] {
	const today = berlinDayKey(new Date(now));
	const monday = shiftDay(today, -weekdayIndex(today));
	return WEEKS.map((week) =>
		WEEKDAYS.map((weekday) => {
			const key = shiftDay(monday, week * 7 + weekday);
			return {
				key,
				due: chores.filter((chore) => dueDayKey(chore.nextDueAt) === key),
				done: chores.filter(
					(chore) => chore.lastCompletedAt && dueDayKey(chore.lastCompletedAt) === key,
				),
			};
		}),
	);
}
