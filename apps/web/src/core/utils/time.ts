import { dateTimeFormat } from '@/shared/i18n/intl';
import { dayMonthOptions, type Locale } from '@/shared/i18n/locale';
import type { Message } from '@/shared/i18n/message';
import { STANDALONE } from '@/shared/i18n/standalone';

const MS_PER_MINUTE = 60_000;
export const MS_PER_HOUR = 60 * MS_PER_MINUTE;
export const MS_PER_DAY = 24 * MS_PER_HOUR;

export function parseTimestamp(value: string | Date): number | null {
	const timestamp = new Date(value).getTime();
	return Number.isNaN(timestamp) ? null : timestamp;
}

export function parseValidDate(value: string | Date): Date | null {
	const timestamp = parseTimestamp(value);
	return timestamp === null ? null : new Date(timestamp);
}

/**
 * Whole calendar days (device zone) from `from` to `to`. A 24h-bucket
 * is wrong near midnight: 47h ahead from 08:00 is the day after tomorrow, not "morgen".
 */
export function calendarDaysBetween(from: Date, to: Date): number {
	const day = (d: Date) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
	return Math.round((day(to) - day(from)) / MS_PER_DAY);
}

function shortDateTime(locale: Locale): Intl.DateTimeFormatOptions {
	return { ...dayMonthOptions(locale), hour: '2-digit', minute: '2-digit' };
}

/** Relative time as data: buckets for the past and future; the date fallback is formatted in `locale`. */
export function relativeTimeMessage(iso: string, now = Date.now(), locale: Locale = 'de'): Message {
	const date = parseValidDate(iso);
	if (!date) return { key: 'common.time.unknown' };
	const diff = now - date.getTime();
	const absolute = (): Message => ({
		key: 'common.time.date',
		values: { date: dateTimeFormat(locale, shortDateTime(locale)).format(date) },
	});

	if (diff <= -MS_PER_MINUTE) {
		const until = -diff;
		if (until < MS_PER_HOUR) {
			return {
				key: 'common.time.minutesAhead',
				values: { count: Math.floor(until / MS_PER_MINUTE) },
			};
		}
		if (until < MS_PER_DAY) {
			return { key: 'common.time.hoursAhead', values: { count: Math.floor(until / MS_PER_HOUR) } };
		}
		if (until < 7 * MS_PER_DAY) {
			const d = calendarDaysBetween(new Date(now), date);
			return d === 1
				? { key: 'common.time.tomorrow' }
				: { key: 'common.time.daysAhead', values: { count: d } };
		}
		return absolute();
	}

	if (diff < MS_PER_MINUTE) return { key: 'common.time.justNow' };
	if (diff < MS_PER_HOUR) {
		return { key: 'common.time.minutesAgo', values: { count: Math.floor(diff / MS_PER_MINUTE) } };
	}
	if (diff < MS_PER_DAY) {
		return { key: 'common.time.hoursAgo', values: { count: Math.floor(diff / MS_PER_HOUR) } };
	}
	if (diff < 7 * MS_PER_DAY) {
		const d = calendarDaysBetween(date, new Date(now));
		return d === 1
			? { key: 'common.time.yesterday' }
			: { key: 'common.time.daysAgo', values: { count: d } };
	}
	return absolute();
}

/**
 * Pass the flat's `timeZone` for dates that are its calendar days (chore due
 * dates, absences): a device elsewhere must show the same day the status
 * label ("morgen", "heute fällig") was computed for.
 */
export function formatShortDate(iso: string, timeZone?: string, locale: Locale = 'de'): string {
	const date = parseValidDate(iso);
	if (!date) return STANDALONE[locale].time.unknownDate;
	return dateTimeFormat(locale, { ...dayMonthOptions(locale), timeZone }).format(date);
}

/** The flat's calendar day with year ("06.10.2026"), for due dates; see `formatShortDate`. */
export function formatDayMonthYear(iso: string, timeZone: string, locale: Locale = 'de'): string {
	const date = parseValidDate(iso);
	if (!date) return STANDALONE[locale].time.unknownDate;
	return dateTimeFormat(locale, {
		...dayMonthOptions(locale, true),
		timeZone,
	}).format(date);
}

/** From here on a day and month alone could mean another year. */
const FAR_MS = 300 * MS_PER_DAY;

/** The year of a date, only where it is in doubt: in January a day of December needs none. */
export function yearIfFar(date: Date, now: Date): { year?: 'numeric' } {
	return Math.abs(date.getTime() - now.getTime()) > FAR_MS ? { year: 'numeric' } : {};
}

/**
 * Absence range in words ("28. bis 30. Dez."): the flat's days, see `formatShortDate`. A month both
 * ends share prints once, a single day too; the years on demand, or where the range crosses into the
 * next one and is far enough away to doubt them.
 */
export function formatShortDateRange(
	startIso: string,
	endIso: string,
	timeZone: string,
	locale: Locale = 'de',
	withYear = false,
	now: Date = new Date(),
): string {
	const start = parseValidDate(startIso);
	const end = parseValidDate(endIso);
	if (!start || !end) return STANDALONE[locale].time.unknownDate;
	const day = { day: 'numeric', month: 'short', timeZone } as const;
	const year = dateTimeFormat(locale, { year: 'numeric', timeZone });
	const crossesYears = year.format(start) !== year.format(end);
	const years = withYear || (crossesYears && Boolean(yearIfFar(start, now).year));
	const format = dateTimeFormat(locale, years ? { ...day, year: 'numeric' } : day);
	return (
		// formatRange adds both years by itself as soon as they differ.
		(
			crossesYears && !years
				? `${format.format(start)} – ${format.format(end)}`
				: format.formatRange(start, end)
		)
			// A narrow line breaks at the word between the days, never inside one of them.
			.replace(/\s/g, '\u00a0')
			.replace(/\s*–\s*/, ` ${STANDALONE[locale].time.rangeTo} `)
	);
}

export function formatTimeFull(iso: string, locale: Locale = 'de'): string {
	const date = parseValidDate(iso);
	if (!date) return STANDALONE[locale].time.unknownTime;
	return dateTimeFormat(locale, {
		...dayMonthOptions(locale, true),
		hour: '2-digit',
		minute: '2-digit',
	}).format(date);
}

/** Monday 00:00 (local time) of the week containing `date`. */
export function startOfWeek(date: Date): Date {
	const start = new Date(date.getFullYear(), date.getMonth(), date.getDate());
	start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
	return start;
}

/** Week header for list sections (this week, last week, week of a date); the date is formatted in `locale`. */
export function weekLabelMessage(
	weekStart: Date,
	now = new Date(),
	locale: Locale = 'de',
): Message {
	const weeksAgo = Math.round(
		(startOfWeek(now).getTime() - weekStart.getTime()) / (7 * MS_PER_DAY),
	);
	if (weeksAgo === 0) return { key: 'common.time.thisWeek' };
	if (weeksAgo === 1) return { key: 'common.time.lastWeek' };
	// Without a year, weeks exactly 52 weeks apart share a label and key.
	const sameYear = weekStart.getFullYear() === now.getFullYear();
	const date = dateTimeFormat(locale, {
		...dayMonthOptions(locale, !sameYear),
	}).format(weekStart);
	return { key: 'common.time.weekOf', values: { date } };
}

export function addMonths(date: Date, months: number): Date {
	const next = new Date(date);
	const day = next.getUTCDate();
	next.setUTCMonth(next.getUTCMonth() + months, 1);
	const lastDay = new Date(Date.UTC(next.getUTCFullYear(), next.getUTCMonth() + 1, 0)).getUTCDate();
	next.setUTCDate(Math.min(day, lastDay));
	return next;
}

/**
 * Advance `from` by `months` while keeping the ANCHOR's day-of-month, so a
 * month-end due date never drifts (anchor day 31: 31.01 → 28.02 → 31.03 →
 * 30.04 …). Chaining plain addMonths would clamp once and stay clamped.
 */
export function addMonthsFromAnchor(from: Date, anchorDay: number, months: number): Date {
	const next = new Date(from);
	next.setUTCMonth(next.getUTCMonth() + months, 1);
	const lastDay = new Date(Date.UTC(next.getUTCFullYear(), next.getUTCMonth() + 1, 0)).getUTCDate();
	next.setUTCDate(Math.min(anchorDay, lastDay));
	return next;
}
