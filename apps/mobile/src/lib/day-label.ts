import { dayKeyOf } from '@/core/utils/flat-day';
import { MS_PER_DAY } from '@/core/utils/time';
import { dateTimeFormat } from '@/shared/i18n/intl';
import { STANDALONE } from '@/shared/i18n/standalone';
import { locale, type useT } from '~/lib/i18n';

const sameYear = dateTimeFormat(locale, {
	weekday: 'long',
	day: 'numeric',
	month: 'long',
	timeZone: 'UTC',
});
const otherYear = dateTimeFormat(locale, {
	day: 'numeric',
	month: 'long',
	year: 'numeric',
	timeZone: 'UTC',
});

const farAway = dateTimeFormat(locale, {
	weekday: 'short',
	day: 'numeric',
	month: 'long',
	year: 'numeric',
	timeZone: 'UTC',
});
const NEAR_MS = 300 * MS_PER_DAY;

/** The day of an event (`YYYY-MM-DD`): with its weekday, and the year only where it could be another. */
export function plannedDay(day: string, now: number): string {
	const date = new Date(`${day}T12:00:00Z`);
	return (Math.abs(date.getTime() - now) < NEAR_MS ? sameYear : farAway).format(date);
}

/** A date that opens a line; most languages write months and weekdays small. */
export const opening = (date: string) => date.slice(0, 1).toLocaleUpperCase(locale) + date.slice(1);

/** One calendar day (`YYYY-MM-DD`) in words; `today` is the flat's current one. */
export function dayLabel(day: string, t: ReturnType<typeof useT>, today: string): string {
	if (day === today) return t('activity.page.today');
	// From noon, because the night the clocks change is not 24 hours before the next one.
	const yesterday = new Date(Date.parse(`${today}T12:00:00Z`) - MS_PER_DAY);
	if (day === dayKeyOf(yesterday, 'UTC')) return t('activity.page.yesterday');
	const date = new Date(`${day}T12:00:00Z`);
	if (Number.isNaN(date.getTime())) return t('expenses.history.unknownDate');
	return (day.slice(0, 4) === today.slice(0, 4) ? sameYear : otherYear).format(date);
}

/** „21. Jan.“, for a date inside a line of text. */
export function shortDay(iso: string, timeZone: string): string {
	const date = new Date(iso);
	if (Number.isNaN(date.getTime())) return '';
	// A yearly chore done today is due on the same day and month.
	const far = Math.abs(date.getTime() - Date.now()) > 300 * MS_PER_DAY;
	return dateTimeFormat(locale, {
		day: 'numeric',
		month: 'short',
		...(far && { year: 'numeric' }),
		timeZone,
	}).format(date);
}

/** „21. Jan. bis 3. Feb.“, or the one day; Hermes has no `formatRange`. */
export function shortRange(from: string, to: string, timeZone: string): string {
	const [first, last] = [shortDay(from, timeZone), shortDay(to, timeZone)];
	return first === last ? first : `${first} ${STANDALONE[locale].time.rangeTo} ${last}`;
}

/** The later of two days as `YYYY-MM-DD`. */
export const laterDay = (a: string, b: string) => (a.localeCompare(b) < 0 ? b : a);
