import { MS_PER_DAY, parseValidDate } from '@/core/utils/time';
import { calendarDayDistance } from '@/features/chores/chore-status';
import { dateTimeFormat } from '@/shared/i18n/intl';
import type { Locale } from '@/shared/i18n/locale';

/** From here on a day and month may mean two dates: a yearly chore done today is due on the same one. */
const FAR_MS = 300 * MS_PER_DAY;
export const isFar = (date: Date): boolean => Math.abs(date.getTime() - Date.now()) > FAR_MS;

/**
 * A day of the flat in the wanted format, with the year where it is far away; empty for an unreadable date. Safari writes "Do. 31. Dez." and
 * "15 Sep" where the server has "Do., 31. Dez." and "15 Sept", and React then throws the server's
 * page away, so both get the same marks here.
 */
export function formatDay(
	iso: string,
	locale: Locale,
	zone: string,
	options: Intl.DateTimeFormatOptions,
) {
	const date = parseValidDate(iso);
	if (!date) return '';
	const year = isFar(date) ? ({ year: 'numeric' } as const) : {};
	return dateTimeFormat(locale, { ...year, ...options, timeZone: zone })
		.format(date)
		.replace(/^([A-Z][a-z]\.) /, '$1, ')
		.replace(/\bSept\b(?!\.)/, 'Sep');
}

export const longDay = (iso: string, locale: Locale, zone: string): string =>
	formatDay(iso, locale, zone, { weekday: 'long', day: 'numeric', month: 'long' });

/** A line never breaks between the day and its month. */
export const shortDay = (iso: string, locale: Locale, zone: string): string =>
	formatDay(iso, locale, zone, { day: 'numeric', month: 'short' }).replace(/ /g, '\u00a0');

/** Whether rowDay gives a weekday or a date; many languages word "since Monday" and "since 8 Dec" differently. */
export function rowDayKind(iso: string, zone: string, now = Date.now()): 'weekday' | 'date' {
	return Math.abs(calendarDayDistance(iso, now, zone) ?? 0) < 7 ? 'weekday' : 'date';
}

/** Day of a chore in a row: the weekday where it is clear which one, else the date. */
export function rowDay(iso: string, locale: Locale, zone: string, now = Date.now()): string {
	return rowDayKind(iso, zone, now) === 'weekday'
		? formatDay(iso, locale, zone, { weekday: 'long' })
		: shortDay(iso, locale, zone);
}
