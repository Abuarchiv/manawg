import { dayKeyOf } from '@/core/utils/flat-day';
import { addMonthsFromAnchor, MS_PER_DAY, parseTimestamp } from '@/core/utils/time';
import { timedRecurrenceStart } from './event-recurrence';
import {
	BYDAY_TO_INDEX,
	formatRecurrenceRule,
	parseRecurrenceRule,
	type RecurrenceByDay,
} from './event-recurrence-rule';

const WEEKDAYS = Object.keys(BYDAY_TO_INDEX) as RecurrenceByDay[];

const shiftedWeekday = (day: RecurrenceByDay, days: number): RecurrenceByDay =>
	WEEKDAYS[(BYDAY_TO_INDEX[day] + days + 7) % 7] ?? day;

/** The calendar day a series start or exception falls on: UTC for all-day series, else the zone's. */
function seriesDayKey(instant: Date, allDay: boolean, zone: string): string {
	return allDay ? instant.toISOString().slice(0, 10) : dayKeyOf(instant, zone);
}

/**
 * The rule with every removed occurrence moved the way the series start moved. Exceptions keep
 * their calendar day relative to the start (a day of the flat for timed series, a UTC day for all-day
 * ones) and take the new start's time of day, so they also survive daylight-saving changes and a
 * switch between timed and all-day. MONTHLY and YEARLY exceptions keep their month offset from
 * the start instead of a day offset, so they stay on an occurrence of the moved series.
 */
export function withShiftedExclusions(
	recurrence: string,
	previousStartsAt: string,
	nextStartsAt: string,
	allDay: boolean,
	zone: string,
	previousAllDay: boolean = allDay,
): string {
	const rule = parseRecurrenceRule(recurrence);
	const previous = parseTimestamp(previousStartsAt);
	const next = parseTimestamp(nextStartsAt);
	if (!rule?.exdates || rule.exdates.length === 0 || previous === null || next === null) {
		return recurrence;
	}
	if (previous === next && allDay === previousAllDay) return recurrence;
	const dayOf = (key: string) => Date.parse(`${key}T12:00:00Z`);
	const dayShift = Math.round(
		(dayOf(seriesDayKey(new Date(next), allDay, zone)) -
			dayOf(seriesDayKey(new Date(previous), previousAllDay, zone))) /
			MS_PER_DAY,
	);
	const monthly = rule.freq === 'MONTHLY' || rule.freq === 'YEARLY';
	const nextAnchor = new Date(`${seriesDayKey(new Date(next), allDay, zone)}T00:00:00Z`);
	const monthsFrom = (key: string) => Number(key.slice(0, 4)) * 12 + Number(key.slice(5, 7));
	const previousMonths = monthsFrom(seriesDayKey(new Date(previous), previousAllDay, zone));
	const shiftedDay = (instant: string) => {
		const key = seriesDayKey(new Date(instant), previousAllDay, zone);
		if (monthly) {
			const months = monthsFrom(key) - previousMonths;
			return addMonthsFromAnchor(nextAnchor, nextAnchor.getUTCDate(), months)
				.toISOString()
				.slice(0, 10);
		}
		return new Date(dayOf(key) + dayShift * MS_PER_DAY).toISOString().slice(0, 10);
	};
	const exdates = rule.exdates.map((instant) => {
		const day = shiftedDay(instant);
		const moved = allDay
			? new Date(`${day}T${new Date(next).toISOString().slice(11)}`)
			: timedRecurrenceStart(new Date(next), day, zone);
		return (moved ?? new Date(Date.parse(instant) + (next - previous))).toISOString();
	});
	return formatRecurrenceRule({ ...rule, exdates: exdates.sort() });
}

/** The series rule of a save: empty means none, otherwise removed occurrences follow the start. */
export function shiftedSeriesRule(
	rule: string,
	previousStartsAt: string,
	nextStart: Date,
	allDay: boolean,
	zone: string,
	previousAllDay: boolean,
): string | null {
	if (!rule) return null;
	return withShiftedExclusions(
		rule,
		previousStartsAt,
		nextStart.toISOString(),
		allDay,
		zone,
		previousAllDay,
	);
}

/**
 * The rule of a timed series whose flat moves to another time zone. The start stays the instant it
 * is and from now on repeats by the new clock, so its dates can differ from the old ones by an hour
 * or fall on the neighbouring weekday. What the rule says about single dates follows: the third
 * occurrence stays removed, and the last one stays the last. One case is not exact: with BYDAY and an
 * interval of several weeks, a day that crosses from Saturday to Sunday or back lands in another week.
 */
export function ruleInZone(recurrence: string, start: Date, from: string, to: string): string {
	const rule = parseRecurrenceRule(recurrence);
	if (!rule) return recurrence;
	const midnight = (key: string) => new Date(`${key}T00:00:00Z`);
	const previous = midnight(dayKeyOf(start, from));
	const next = midnight(dayKeyOf(start, to));
	const dayShift = Math.round((next.getTime() - previous.getTime()) / MS_PER_DAY);
	const monthly = rule.freq === 'MONTHLY' || rule.freq === 'YEARLY';
	/** Months or days between the start and the date an instant belongs to, by the old clock. */
	const stepOf = (instant: Date): number => {
		const day = midnight(dayKeyOf(instant, from));
		return monthly
			? (day.getUTCFullYear() - previous.getUTCFullYear()) * 12 +
					(day.getUTCMonth() - previous.getUTCMonth())
			: Math.round((day.getTime() - previous.getTime()) / MS_PER_DAY);
	};
	const startAt = (step: number, anchor: Date, zone: string): Date | null => {
		const day = monthly
			? addMonthsFromAnchor(anchor, anchor.getUTCDate(), step)
			: new Date(anchor.getTime() + step * MS_PER_DAY);
		return timedRecurrenceStart(start, day.toISOString().slice(0, 10), zone);
	};
	const moved = (iso: string): string => {
		const step = stepOf(new Date(iso));
		return startAt(step, next, to)?.toISOString() ?? iso;
	};
	const movedUntil = (iso: string): string => {
		const step = stepOf(new Date(iso));
		const sameStep = startAt(step, previous, from);
		const isReached = sameStep === null || sameStep.getTime() <= Date.parse(iso);
		return startAt(isReached ? step : step - 1, next, to)?.toISOString() ?? iso;
	};
	return formatRecurrenceRule({
		...rule,
		...(rule.byDay && { byDay: rule.byDay.map((day) => shiftedWeekday(day, dayShift)) }),
		...(rule.until !== undefined && { until: movedUntil(rule.until) }),
		...(rule.exdates && { exdates: rule.exdates.map(moved).sort() }),
	});
}
