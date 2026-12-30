/**
 * Pure helpers for recurring-chore due-date math.
 *
 * The next due date anchors on the previous due date so the cadence stays
 * stable (a monthly chore completed 5 days early must not slide 5 days earlier,
 * which would drift ~60 days off-cadence over a year). Once the due day has
 * passed, it re-anchors on `completedAt` so a massively overdue chore is not
 * scheduled in the past:
 *
 *   nextDueAt = (late ? completedAt : prevDueAt) + interval
 *
 * `recurrenceType: 'days' | 'months'` exists because "monatlich" as
 * `intervalDays = 30` would drift (12×30 = 360 days). The 'months' branch adds
 * calendar months so 12 monthly cycles land on the same calendar day each
 * year. Month-end is clamped (Jan 31 + 1 month → Feb 28/29, NOT March 3).
 *
 * A `'fixed'` chore (weekday- or day-of-month-bound) never re-anchors: it steps from the
 * previous due date, keeping its time of day, and skips whole intervals until the result lies
 * after the completion. When the chore was done is otherwise ignored.
 *
 * Both branches step on the calendar of the flat's time zone, so the wall-clock time
 * (and near midnight the weekday) does not shift across DST.
 */

import type { ChoreRecurrenceType, ChoreScheduleMode } from '@/core/db/schema';
import {
	dayKeyOf,
	instantAtWallTime,
	instantAtWallTimeOrAfterGap,
	wallMinutes,
} from '@/core/utils/flat-day';

const MS_PER_MINUTE = 60 * 1000;
const MINUTES_PER_HOUR = 60;
/** Bounds the catch-up of a fixed chore that was left open for years (a daily one: ~27 years). */
const MAX_FIXED_STEPS = 10_000;

interface WallTime {
	year: number;
	/** 0-based month, like `Date.getUTCMonth()`. */
	month: number;
	day: number;
	minutes: number;
	subMinuteMs: number;
}

function toWallTime(date: Date, zone: string): WallTime {
	const [year, month, day] = dayKeyOf(date, zone).split('-').map(Number) as [
		number,
		number,
		number,
	];
	return {
		year,
		month: month - 1,
		day,
		minutes: wallMinutes(date, zone),
		subMinuteMs: ((date.getTime() % MS_PER_MINUTE) + MS_PER_MINUTE) % MS_PER_MINUTE,
	};
}

function fromWallTime(wall: WallTime, zone: string): Date {
	// Normalize overflowing day/month values (e.g. day 35) via UTC calendar math.
	const normalized = new Date(Date.UTC(wall.year, wall.month, wall.day));
	const dayKey = normalized.toISOString().slice(0, 10);
	const instant = instantAtWallTimeOrAfterGap(dayKey, wall.minutes, zone);
	if (!instant) throw new Error(`Cannot resolve the wall time on ${dayKey} in ${zone}`);
	return new Date(instant.getTime() + wall.subMinuteMs);
}

/**
 * Undo the one-hour push `fromWallTime` applies inside the spring-forward
 * gap. Without this, a chore due at 02:30 lands on 03:30 that night and then
 * keeps 03:30 forever, because every later cycle copies the previous due
 * time. Only a due time on a day whose clock skipped the anchor's time is
 * corrected, so a time the user moved deliberately stays as it is.
 */
function restoreGapShiftedTime(wall: WallTime, zone: string, anchorAt?: Date): WallTime {
	if (!anchorAt) return wall;
	const anchorMinutes = wallMinutes(anchorAt, zone);
	if (wall.minutes !== anchorMinutes + MINUTES_PER_HOUR) return wall;
	const dayKey = new Date(Date.UTC(wall.year, wall.month, wall.day)).toISOString().slice(0, 10);
	if (instantAtWallTime(dayKey, anchorMinutes, zone)) return wall;
	return { ...wall, minutes: anchorMinutes };
}

function daysInMonth(year: number, month: number): number {
	return new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
}

/**
 * A completion is late only once the due *day* has passed. Finishing a
 * chore on its due day after the due time is the normal case and must not
 * re-anchor the cadence.
 */
export function isLateCompletion(prevDueAt: Date, completedAt: Date, zone: string): boolean {
	return dayKeyOf(completedAt, zone) > dayKeyOf(prevDueAt, zone);
}

/**
 * Compute the next due date for a recurring chore after completion.
 *
 * All calendar math runs on the wall clock of the flat, so a daily cadence
 * keeps its local time across DST switches and month-end clamping follows the
 * calendar day members see.
 *
 * @param prevDueAt      the chore's current `nextDueAt` before completion
 * @param interval       cadence in days OR months (see `recurrenceType`);
 *                       `0` keeps the previous due (one-shot)
 * @param completedAt    timestamp at which the chore was completed
 * @param zone           time zone of the flat
 * @param recurrenceType `'days'` (calendar days, legacy default) or
 *                       `'months'` (calendar months)
 * @param anchorAt       original cadence anchor; keeps the month-end
 *                       day-of-month stable across clamps (31.01 → 28.02 →
 *                       31.03). Omitted for a chore
 *                       that is not stored yet: prevDueAt is the anchor then.
 * @param scheduleMode   `'floating'` (default) re-anchors a late completion on
 *                       `completedAt`; `'fixed'` keeps the cadence (see above)
 */
export function computeNextDueAt(
	prevDueAt: Date,
	interval: number,
	completedAt: Date,
	zone: string,
	recurrenceType: ChoreRecurrenceType = 'days',
	anchorAt?: Date,
	scheduleMode: ChoreScheduleMode = 'floating',
): Date {
	if (!Number.isFinite(interval) || interval <= 0) {
		// One-shot / non-recurring chore: do not advance the cadence. The
		// route still rotates the assignee, so we return the existing due
		// date unchanged (acts as a no-op for the cadence stamp).
		return new Date(prevDueAt.getTime());
	}
	if (scheduleMode === 'fixed') {
		return computeFixedNextDueAt(prevDueAt, interval, completedAt, zone, recurrenceType, anchorAt);
	}
	// A LATE completion (a later day) re-anchors the cycle on
	// completedAt (documented behavior). Early and same-day completions keep
	// the previous due so the cadence does not slide.
	const late = isLateCompletion(prevDueAt, completedAt, zone);
	const base = late
		? toWallTime(completedAt, zone)
		: restoreGapShiftedTime(toWallTime(prevDueAt, zone), zone, anchorAt);
	// Keep the stored anchor so a month-end clamp (31.01 → 28.02) does not
	// chain into a permanent day-of-month drift.
	const anchorDay = toWallTime(late ? completedAt : (anchorAt ?? prevDueAt), zone).day;
	return stepOnce(base, interval, recurrenceType, anchorDay, zone);
}

/** One cadence step from `base`; months clamp to the month length but aim for `anchorDay`. */
function stepOnce(
	base: WallTime,
	interval: number,
	recurrenceType: ChoreRecurrenceType,
	anchorDay: number,
	zone: string,
): Date {
	if (recurrenceType === 'months') {
		const target = new Date(Date.UTC(base.year, base.month + interval, 1));
		const year = target.getUTCFullYear();
		const month = target.getUTCMonth();
		const day = Math.min(anchorDay, daysInMonth(year, month));
		return fromWallTime({ ...base, year, month, day }, zone);
	}
	return fromWallTime({ ...base, day: base.day + interval }, zone);
}

/** Steps from the previous due date until the result is after `completedAt`; at least once. */
function computeFixedNextDueAt(
	prevDueAt: Date,
	interval: number,
	completedAt: Date,
	zone: string,
	recurrenceType: ChoreRecurrenceType,
	anchorAt?: Date,
): Date {
	const anchorDay = toWallTime(anchorAt ?? prevDueAt, zone).day;
	let due = prevDueAt;
	for (let step = 0; step < MAX_FIXED_STEPS; step += 1) {
		due = stepOnce(
			restoreGapShiftedTime(toWallTime(due, zone), zone, anchorAt),
			interval,
			recurrenceType,
			anchorDay,
			zone,
		);
		if (due.getTime() > completedAt.getTime()) break;
	}
	return due;
}
