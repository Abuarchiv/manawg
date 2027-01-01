import { endOfDay, nextDayStart, startOfDay } from '@/core/utils/flat-day';
import { todayInputValue } from '@/core/utils/local-date';
import { MS_PER_DAY, parseTimestamp } from '@/core/utils/time';
import { type EventOccurrence, eventDateForDisplay } from '@/features/events/events';
import { dateTimeFormat } from '@/shared/i18n/intl';
import type { Locale } from '@/shared/i18n/locale';
import type { Message } from '@/shared/i18n/message';
import type { TodayImportantItem } from './dashboard-today';

const MAX_EVENTS = 2;

/**
 * What to load: today and tomorrow of the flat with two days around them. All-day events sit at UTC
 * midnight and a device can be a day beside the flat; `getNextEvents` then picks the exact ones.
 */
export function nextEventsWindow(zone: string, now = Date.now()) {
	const today = startOfDay(new Date(now), zone);
	const to = endOfDay(nextDayStart(today, zone), zone);
	return {
		from: new Date(today.getTime() - 2 * MS_PER_DAY),
		to: new Date(to.getTime() + 2 * MS_PER_DAY),
	};
}

/** The next events up to tomorrow evening as rows of the start page; one that is over is left out. */
export function getNextEvents(input: {
	shareCode: string;
	events: readonly EventOccurrence[];
	now?: number;
	locale?: Locale;
}): TodayImportantItem[] {
	const now = input.now ?? Date.now();
	const base = `/wg/${encodeURIComponent(input.shareCode)}/chores`;
	const clock = dateTimeFormat(input.locale ?? 'de', {
		hour: '2-digit',
		minute: '2-digit',
	});
	// Days and times as on the plan, which shows them in the time zone of the device.
	const date = new Date(now);
	const today = todayInputValue(date);
	const tomorrow = todayInputValue(
		new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1),
	);
	return input.events
		.flatMap((event) => {
			const start = parseTimestamp(event.startsAt);
			if (start === null) return [];
			const shown = eventDateForDisplay(event.startsAt, event.allDay);
			const day = todayInputValue(shown);
			if (day > tomorrow) return [];
			const end = parseTimestamp(event.endsAt ?? event.startsAt) ?? start;
			const lastDay = todayInputValue(
				eventDateForDisplay(event.endsAt ?? event.startsAt, event.allDay),
			);
			if (event.allDay ? lastDay < today : end < now) return [];
			const time: string | Message = event.allDay
				? { key: 'home.agenda.allDay' }
				: start <= now
					? { key: 'home.agenda.ongoing' }
					: clock.format(new Date(start));
			const when: Message = {
				key: 'home.agenda.on',
				values: {
					day: day > today ? 'tomorrow' : 'today',
					time,
				},
			};
			const item: TodayImportantItem = {
				kind: 'event',
				entityId: `${event.eventId}:${event.occurrenceIndex}`,
				title: event.title,
				detail: event.location
					? { key: 'home.agenda.withLocation', values: { when, location: event.location } }
					: when,
				href: `${base}?event=${encodeURIComponent(event.eventId)}&at=${encodeURIComponent(event.startsAt)}`,
				tone: 'neutral',
				isPersonal: false,
			};
			return [{ start: shown.getTime(), item }];
		})
		.sort((a, b) => a.start - b.start)
		.slice(0, MAX_EVENTS)
		.map(({ item }) => item);
}
