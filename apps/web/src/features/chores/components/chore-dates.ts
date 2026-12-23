import { parseValidDate } from '@/core/utils/time';
import { calendarDayDistance } from '@/features/chores/chore-status';
import { dateTimeFormat } from '@/shared/i18n/intl';
import type { Locale } from '@/shared/i18n/locale';

/** A Berlin day in the wanted format; empty for an unreadable date. */
export function formatDay(iso: string, locale: Locale, options: Intl.DateTimeFormatOptions) {
	const date = parseValidDate(iso);
	return date ? dateTimeFormat(locale, { ...options, timeZone: 'Europe/Berlin' }).format(date) : '';
}

export const longDay = (iso: string, locale: Locale): string =>
	formatDay(iso, locale, { weekday: 'long', day: 'numeric', month: 'long' });

/** A line never breaks between the day and its month. */
export const shortDay = (iso: string, locale: Locale): string =>
	formatDay(iso, locale, { day: 'numeric', month: 'short' }).replace(/ /g, '\u00a0');

/** Day of a chore in a row: the weekday where it is clear which one, else the date. */
export function rowDay(iso: string, locale: Locale): string {
	const days = calendarDayDistance(iso, Date.now()) ?? 0;
	return Math.abs(days) < 7 ? formatDay(iso, locale, { weekday: 'long' }) : shortDay(iso, locale);
}
