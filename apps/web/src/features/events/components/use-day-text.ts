import { useLocale, useTranslations } from 'next-intl';
import { useDayText } from '@/core/hooks/use-day-text';
import { isSameDay } from '@/features/events/event-display';
import { type EventOccurrence, eventDateForDisplay } from '@/features/events/events';
import { dateTimeFormat } from '@/shared/i18n/intl';
import type { Locale } from '@/shared/i18n/locale';

/**
 * When an event starts ("19:00 Uhr" or "ganztägig"), if it says so until when it runs ("bis 21:00
 * Uhr"), and both in one ("19:00 bis 21:00 Uhr").
 */
export function useEventTimes() {
	const t = useTranslations('events.time');
	const locale = useLocale() as Locale;
	const dayText = useDayText();
	const format = dateTimeFormat(locale, { hour: '2-digit', minute: '2-digit' });
	const clock = (date: Date) => t('clock', { time: format.format(date) });
	return ({
		startsAt,
		endsAt,
		allDay,
	}: Pick<EventOccurrence, 'startsAt' | 'endsAt' | 'allDay'>) => {
		const start = eventDateForDisplay(startsAt, allDay);
		const end = endsAt ? eventDateForDisplay(endsAt, allDay) : null;
		const until = end && [isSameDay(start, end) ? null : dayText(end), allDay ? null : clock(end)];
		const to = until?.filter(Boolean).join(', ') || null;
		return {
			from: allDay ? t('allDay') : clock(start),
			until: to && t('until', { when: to }),
			range: allDay || !to ? null : t('range', { from: format.format(start), to }),
		};
	};
}
