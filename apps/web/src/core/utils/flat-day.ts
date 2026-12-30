/**
 * Day boundaries and wall-clock times in the time zone of a flat.
 *
 * Server processes run in UTC and devices run anywhere, so `setHours(0, 0, 0, 0)` gives the wrong
 * midnight. Every helper takes the IANA zone of the flat (`wgs.time_zone`) and stays right on days
 * of 23 or 25 hours, also where the clock changes at midnight (Beirut, Santiago, Havana).
 */

import { MS_PER_DAY, MS_PER_HOUR } from './time';

const MS_PER_MINUTE = 60_000;
const DAY_KEY = /^(\d{4})-(\d{2})-(\d{2})$/;
// From any midnight, +30h lands in the following day whether the current one has 23, 24 or 25 hours.
const NEXT_DAY_PROBE_MS = 30 * MS_PER_HOUR;

const formats = new Map<string, Intl.DateTimeFormat>();

/** Date and time that the clock in the zone shows; building a format is expensive, so there is one per zone. */
function wallClock(date: Date, zone: string): { day: string; minutes: number } {
	let format = formats.get(zone);
	if (!format) {
		format = new Intl.DateTimeFormat('en-CA', {
			timeZone: zone,
			year: 'numeric',
			month: '2-digit',
			day: '2-digit',
			hour: '2-digit',
			minute: '2-digit',
			hourCycle: 'h23',
		});
		formats.set(zone, format);
	}
	// By digits: engines differ in what stands between the date and the time.
	const [year, month, day, hours, minutes] = format.format(date).match(/\d+/g) ?? [];
	return { day: `${year}-${month}-${day}`, minutes: Number(hours) * 60 + Number(minutes) };
}

/** Calendar date (YYYY-MM-DD) of the instant in the zone. */
export function dayKeyOf(date: Date, zone: string): string {
	return wallClock(date, zone).day;
}

/** Minutes since midnight that the clock in the zone shows at the instant. */
export function wallMinutes(date: Date, zone: string): number {
	return wallClock(date, zone).minutes;
}

/** Vienna and Berlin are two zones with one clock, in winter and in summer. Samoa's two are a day apart. */
export function sameClock(a: string, b: string): boolean {
	const year = new Date().getFullYear();
	return [0, 6].every((month) => {
		const date = new Date(Date.UTC(year, month, 15));
		return wallMinutes(date, a) === wallMinutes(date, b) && dayKeyOf(date, a) === dayKeyOf(date, b);
	});
}

/**
 * Calendar day of a stored value: a YYYY-MM-DD key passes through, an ISO instant is converted,
 * anything unreadable gives '' (an empty form field).
 */
export function toDayKey(value: string, zone: string): string {
	if (DAY_KEY.test(value)) return value;
	const instant = new Date(value);
	return Number.isNaN(instant.getTime()) ? '' : dayKeyOf(instant, zone);
}

/**
 * Whole calendar days from `from` to `to` (negative when `to` is earlier). Counts date changes, not
 * 24h spans: a chore due this evening is 0 days away, and days of 23 or 25 hours count as one.
 */
export function calendarDayDistance(from: Date, to: Date, zone: string): number {
	const dayMs = (date: Date) => Date.parse(`${dayKeyOf(date, zone)}T12:00:00Z`);
	return Math.round((dayMs(to) - dayMs(from)) / MS_PER_DAY);
}

/** The instants, earliest first, at which the clock in the zone shows `minutes` on `dayKey`. */
function instantsAt(dayKey: string, minutes: number, zone: string): Date[] {
	const match = DAY_KEY.exec(dayKey);
	if (!match) throw new Error(`Unexpected day key: ${dayKey}`);
	const asUtc =
		Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])) + minutes * MS_PER_MINUTE;
	// The offsets a day before and after cover both sides of a clock change in between.
	const offsets = [asUtc - MS_PER_DAY, asUtc + MS_PER_DAY].map((probe) => {
		const wall = wallClock(new Date(probe), zone);
		return Date.parse(`${wall.day}T00:00:00Z`) + wall.minutes * MS_PER_MINUTE - probe;
	});
	return [...new Set(offsets)]
		.map((offset) => new Date(asUtc - offset))
		.filter((instant) => {
			const wall = wallClock(instant, zone);
			return wall.day === dayKey && wall.minutes === minutes;
		})
		.sort((a, b) => a.getTime() - b.getTime());
}

/**
 * The instant at which the clock in the zone shows `minutes` on `dayKey`; the later one of the hour
 * that repeats in autumn. Null only for times the clock skips that day in spring.
 */
export function instantAtWallTime(dayKey: string, minutes: number, zone: string): Date | null {
	return instantsAt(dayKey, minutes, zone).at(-1) ?? null;
}

/** Like `instantAtWallTime`, but a skipped time resolves to the same minute one hour later. */
export function instantAtWallTimeOrAfterGap(
	dayKey: string,
	minutes: number,
	zone: string,
): Date | null {
	return instantAtWallTime(dayKey, minutes, zone) ?? instantAtWallTime(dayKey, minutes + 60, zone);
}

/** The instant at which the clock in `to` shows what the one in `from` shows at `date`. */
export function moveWallTime(date: Date, from: string, to: string): Date {
	const wall = wallClock(date, from);
	const moved = instantAtWallTimeOrAfterGap(wall.day, wall.minutes, to);
	return moved ? new Date(moved.getTime() + (date.getTime() % MS_PER_MINUTE)) : date;
}

/** Instant at which the day containing `date` began in the zone. */
export function startOfDay(date: Date, zone: string): Date {
	const key = dayKeyOf(date, zone);
	const start = instantsAt(key, 0, zone)[0] ?? instantAtWallTime(key, 60, zone);
	if (!start) throw new Error(`Cannot resolve the start of ${key} in ${zone}`);
	return start;
}

/** Last millisecond of the day containing `date`. */
export function endOfDay(date: Date, zone: string): Date {
	return new Date(nextDayStart(startOfDay(date, zone), zone).getTime() - 1);
}

/** Start of the day after the one that begins at `dayStart`. */
export function nextDayStart(dayStart: Date, zone: string): Date {
	return startOfDay(new Date(dayStart.getTime() + NEXT_DAY_PROBE_MS), zone);
}

/** Start of the day before the one that begins at `dayStart`. */
export function prevDayStart(dayStart: Date, zone: string): Date {
	return startOfDay(new Date(dayStart.getTime() - 1), zone);
}

/**
 * An instant that lies on `dayKey` in the zone and in UTC alike, so that stepping it by UTC months
 * stays on the day: noon in the zone, or the middle of the shared hours far from Greenwich.
 */
export function instantOfDay(dayKey: string, zone: string): Date | null {
	const noon = instantAtWallTime(dayKey, 12 * 60, zone);
	if (!noon || noon.toISOString().startsWith(dayKey)) return noon;
	const utcStart = Date.parse(`${dayKey}T00:00:00Z`);
	const from = Math.max(startOfDay(noon, zone).getTime(), utcStart);
	const to = Math.min(endOfDay(noon, zone).getTime() + 1, utcStart + MS_PER_DAY);
	return new Date((from + to) / 2);
}
