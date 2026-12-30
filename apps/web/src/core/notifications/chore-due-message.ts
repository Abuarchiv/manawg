import { calendarDayDistance } from '@/core/utils/flat-day';
import { formatShortDate } from '@/core/utils/time';
import { dateTimeFormat } from '@/shared/i18n/intl';
import type { Locale } from '@/shared/i18n/locale';
import type { PushT } from './notifications';

/** A bundled chore reminder names this many chores and counts the rest. */
const CHORE_TITLES_SHOWN = 2;

// Reminders fire around the due day and once a week later, so the single-chore copy follows the
// calendar distance to nextDueAt. A bundle lists several chores without a day, so its wording
// stays neutral about when each was due.
export function choreDueBody(
	t: PushT,
	locale: Locale,
	payload: Record<string, unknown>,
	wgName: string,
	zone: string,
): string {
	const titles = Array.isArray(payload.titles)
		? payload.titles.filter((title): title is string => typeof title === 'string')
		: [];
	if (titles.length > 1) {
		const shown = titles.slice(0, CHORE_TITLES_SHOWN).join(', ');
		const rest = titles.length - CHORE_TITLES_SHOWN;
		const list = rest > 0 ? `${shown} (+${rest})` : shown;
		return payload.unassigned === true
			? `${t('choreDue.manyOpen', { titles: list, wgName })} ${t('choreDue.unassigned')}`
			: t('choreDue.many', { titles: list });
	}
	const body = choreDueSentence(t, locale, payload, wgName, zone);
	return payload.unassigned === true ? `${body} ${t('choreDue.unassigned')}` : body;
}

function choreDueSentence(
	t: PushT,
	locale: Locale,
	payload: Record<string, unknown>,
	wgName: string,
	zone: string,
): string {
	const rawTitle = typeof payload.title === 'string' ? payload.title.trim() : '';
	const title = rawTitle.length > 0 ? rawTitle : t('fallback.task');
	const dueAt = typeof payload.nextDueAt === 'string' ? new Date(payload.nextDueAt) : null;
	if (!dueAt || Number.isNaN(dueAt.getTime())) return t('choreDue.today', { title, wgName });
	const diffDays = calendarDayDistance(new Date(), dueAt, zone);
	if (diffDays < 0) return t('choreDue.overdue', { title, wgName, days: -diffDays });
	if (diffDays === 0) return t('choreDue.today', { title, wgName });
	if (diffDays === 1) return t('choreDue.tomorrow', { title, wgName });
	const date = formatShortDate(dueAt.toISOString(), zone, locale);
	return t('choreDue.onDate', { title, wgName, date });
}

/** A flatmate's reminder of an overdue chore: the weekday within the last week, else the date. */
export function choreReminderText(
	t: PushT,
	locale: Locale,
	payload: Record<string, unknown>,
	zone: string,
): { title: string; body: string } {
	const value = (raw: unknown, fallback: string) =>
		typeof raw === 'string' && raw.trim() ? raw.trim() : fallback;
	const values = {
		actorName: value(payload.actorName, t('fallback.someone')),
		title: value(payload.title, t('fallback.task')),
	};
	const dueAt = new Date(value(payload.nextDueAt, new Date().toISOString()));
	const body =
		-calendarDayDistance(new Date(), dueAt, zone) < 7
			? t('choreReminder.sinceDay', {
					...values,
					day: dateTimeFormat(locale, { weekday: 'long', timeZone: zone }).format(dueAt),
				})
			: t('choreReminder.sinceDate', {
					...values,
					date: formatShortDate(dueAt.toISOString(), zone, locale),
				});
	return { title: t('choreReminder.title'), body };
}
