import { useLocale, useTranslations } from 'next-intl';
import { useDayText } from '@/core/hooks/use-day-text';
import { isSameDay } from '@/features/events/event-display';
import { type EventOccurrence, eventDateForDisplay } from '@/features/events/events';
import { dateTimeFormat } from '@/shared/i18n/intl';
import type { Locale } from '@/shared/i18n/locale';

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
