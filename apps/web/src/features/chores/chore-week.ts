import { dayKeyOf } from '@/core/utils/flat-day';
import { MS_PER_DAY, parseValidDate } from '@/core/utils/time';
import { daysIntoWeek, type WeekStart } from '@/core/utils/week-start';
import { dueDayKey } from '@/features/chores/chore-due-date';
import { computeNextDueAt } from '@/features/chores/chore-recurrence';
import type {
	ChoreCompletion,
	RecurrenceType,
	ScheduleMode,
} from '@/features/chores/components/chore-types';

/** One day of the calendar: what falls due, what was done and what the rhythm brings later. */
export interface PlanDay<T> {
	key: string;
	due: T[];
	/** Each chore as it was done on this day. */
	done: T[];
	/** Rounds after the next one. Nobody is assigned to them yet, and a late completion moves them. */
	expected: T[];
}

interface WeekChore {
	id: string;
	nextDueAt: string;
	lastCompletedAt: string | null;
	lastCompletedByName: string | null;
	/** The last completion is still on its way to the server. */
	unsent?: boolean;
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

/** 0 for the first day of the week to 6 for the last; the week begins on Monday unless told otherwise. */
export const weekdayIndex = (dayKey: string, weekStart?: WeekStart) =>
	daysIntoWeek(new Date(noon(dayKey)).getUTCDay(), weekStart);

/** Days of the rounds after the next due date, up to `lastKey`. A late chore counts from today. */
export function expectedDays(
	chore: Omit<WeekChore, 'lastCompletedByName' | 'lastCompletedAt'>,
	lastKey: string,
	zone: string,
	now = Date.now(),
): Set<string> {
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
			zone,
			chore.recurrenceType,
			anchor,
			chore.scheduleMode,
		);
		const key = dayKeyOf(due, zone);
		if (key > lastKey) return days;
		days.add(key);
		doneAt = due;
	}
}

/**
 * The weeks of the plan, on the flat's days. A chore only knows its last completion;
 * `completions` (oldest first) brings the earlier ones of the week.
 */
export function planWeeks<T extends WeekChore>(
	chores: T[],
	completions: readonly ChoreCompletion[] = [],
	zone: string,
	now = Date.now(),
	weekStart?: WeekStart,
): PlanDay<T>[][] {
	const today = dayKeyOf(new Date(now), zone);
	const first = shiftDay(today, -weekdayIndex(today, weekStart));
	const lastKey = shiftDay(first, WEEKS.length * WEEKDAYS.length - 1);
	const doneOn = new Map<string, Pick<WeekChore, 'lastCompletedAt' | 'lastCompletedByName'>>();
	const markDone = (id: string, lastCompletedAt: string, lastCompletedByName: string | null) =>
		doneOn.set(`${dueDayKey(lastCompletedAt, zone)} ${id}`, {
			lastCompletedAt,
			lastCompletedByName,
		});
	for (const { choreId, completedAt, completedByName } of completions)
		markDone(choreId, completedAt, completedByName);
	for (const { id, lastCompletedAt, lastCompletedByName } of chores)
		if (lastCompletedAt) markDone(id, lastCompletedAt, lastCompletedByName);
	const rhythm = chores.map((chore) => ({ chore, days: expectedDays(chore, lastKey, zone, now) }));
	return WEEKS.map((week) =>
		WEEKDAYS.map((weekday) => {
			const key = shiftDay(first, week * 7 + weekday);
			return {
				key,
				due: chores.filter((chore) => dueDayKey(chore.nextDueAt, zone) === key),
				done: chores.flatMap((chore) => {
					const done = doneOn.get(`${key} ${chore.id}`);
					if (!done) return [];
					const latest = done.lastCompletedAt === chore.lastCompletedAt;
					return [{ ...chore, ...done, unsent: latest && Boolean(chore.unsent), earlier: !latest }];
				}),
				expected: rhythm.filter(({ days }) => days.has(key)).map(({ chore }) => chore),
			};
		}),
	);
}
