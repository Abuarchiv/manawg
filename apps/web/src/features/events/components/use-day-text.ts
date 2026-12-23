import { useLocale, useTranslations } from 'next-intl';
import { MS_PER_DAY } from '@/core/utils/time';
import { isSameDay } from '@/features/events/event-display';
import { type EventOccurrence, eventDateForDisplay } from '@/features/events/events';
import { dateTimeFormat } from '@/shared/i18n/intl';
import type { Locale } from '@/shared/i18n/locale';

/** From here on a day and month alone could mean another year. */
export const FAR_MS = 300 * MS_PER_DAY;

/** A day in words: "Heute, 23. Dezember" or "Fr., 25. Dez."; the year only where it is in doubt. */
export function useDayText(): (date: Date, width?: 'short' | 'long') => string {
	const t = useTranslations('events.agenda');
	const locale = useLocale() as Locale;
	return (date, width = 'long') => {
		const now = new Date();
		const tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
		const near = isSameDay(date, now)
			? 'dayToday'
			: isSameDay(date, tomorrow)
				? 'dayTomorrow'
				: null;
		const text = dateTimeFormat(locale, {
			...(near ? {} : { weekday: width }),
			day: 'numeric',
			month: width,
			...(Math.abs(date.getTime() - now.getTime()) > FAR_MS ? { year: 'numeric' } : {}),
		})
			.format(date)
			// The number of the day stays with its month.
			.replace(/(\d+\.?) (?=\p{L})/u, '$1\u00a0');
		return near ? t(near, { date: text }) : text;
	};
}

/** When an event starts ("19:00" or "ganztägig") and, if it says so, until when it runs. */
export function useEventTimes() {
	const t = useTranslations('events.time');
	const locale = useLocale() as Locale;
	const dayText = useDayText();
	const clock = dateTimeFormat(locale, { hour: '2-digit', minute: '2-digit' });
	return ({
		startsAt,
		endsAt,
		allDay,
	}: Pick<EventOccurrence, 'startsAt' | 'endsAt' | 'allDay'>) => {
		const start = eventDateForDisplay(startsAt, allDay);
		const end = endsAt ? eventDateForDisplay(endsAt, allDay) : null;
		const until = end && [
			isSameDay(start, end) ? null : dayText(end),
			allDay ? null : clock.format(end),
		];
		const to = until?.filter(Boolean).join(', ') || null;
		return {
			from: allDay ? t('allDay') : clock.format(start),
			to,
			until: to && t('until', { when: to }),
		};
	};
}
