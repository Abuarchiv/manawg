import { berlinDayKey } from '@/core/utils/berlin-day';
import { MS_PER_DAY, parseValidDate } from '@/core/utils/time';
import { dueDayKey } from '@/features/chores/chore-due-date';
import { computeNextDueAt } from '@/features/chores/chore-recurrence';
import type { RecurrenceType, ScheduleMode } from '@/features/chores/components/chore-types';

/** One day of the calendar: what falls due, what was last done and what the rhythm brings later. */
export interface PlanDay<T> {
	key: string;
	due: T[];
	done: T[];
	/** Rounds after the next one. Nobody is assigned to them yet, and a late completion moves them. */
	expected: T[];
}

interface WeekChore {
	nextDueAt: string;
	lastCompletedAt: string | null;
	intervalDays: number;
	recurrenceType: RecurrenceType;
	scheduleMode?: ScheduleMode;
	anchorAt?: string;
}

/** This week and the next. */
const WEEKS = [0, 1];
const WEEKDAYS = [0, 1, 2, 3, 4, 5, 6];

const noon = (dayKey: string) => Date.parse(`${dayKey}T12:00:00Z`);
const shiftDay = (dayKey: string, days: number) =>
	new Date(noon(dayKey) + days * MS_PER_DAY).toISOString().slice(0, 10);

/** 0 for Monday to 6 for Sunday. */
export const weekdayIndex = (dayKey: string) => (new Date(noon(dayKey)).getUTCDay() + 6) % 7;

/** Berlin days of the rounds after the next due date, up to `lastKey`. A late chore counts from today. */
function expectedDays(chore: WeekChore, lastKey: string, now: number): Set<string> {
	const days = new Set<string>();
	let due = parseValidDate(chore.nextDueAt);
	if (!due || !(chore.intervalDays > 0)) return days;
	const anchor = parseValidDate(chore.anchorAt ?? '') ?? undefined;
	let doneAt = new Date(Math.max(now, due.getTime()));
	for (;;) {
		due = computeNextDueAt(
			due,
			chore.intervalDays,
			doneAt,
			chore.recurrenceType,
			anchor,
			chore.scheduleMode,
		);
		const key = berlinDayKey(due);
		if (key > lastKey) return days;
		days.add(key);
		doneAt = due;
	}
}

/** The Monday-to-Sunday weeks of the plan, on Berlin days. */
export function planWeeks<T extends WeekChore>(chores: T[], now = Date.now()): PlanDay<T>[][] {
	const today = berlinDayKey(new Date(now));
	const monday = shiftDay(today, -weekdayIndex(today));
	const lastKey = shiftDay(monday, WEEKS.length * WEEKDAYS.length - 1);
	const rhythm = chores.map((chore) => ({ chore, days: expectedDays(chore, lastKey, now) }));
	return WEEKS.map((week) =>
		WEEKDAYS.map((weekday) => {
			const key = shiftDay(monday, week * 7 + weekday);
			return {
				key,
				due: chores.filter((chore) => dueDayKey(chore.nextDueAt) === key),
				done: chores.filter(
					(chore) => chore.lastCompletedAt && dueDayKey(chore.lastCompletedAt) === key,
				),
				expected: rhythm.filter(({ days }) => days.has(key)).map(({ chore }) => chore),
			};
		}),
	);
}
