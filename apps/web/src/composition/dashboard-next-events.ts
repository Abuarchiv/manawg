import { berlinDayKey, endOfBerlinDay, startOfBerlinDay } from '@/core/utils/berlin-day';
import { todayInputValue } from '@/core/utils/local-date';
import { MS_PER_DAY, parseTimestamp } from '@/core/utils/time';
import { type EventOccurrence, eventDateForDisplay } from '@/features/events/events';
import { dateTimeFormat } from '@/shared/i18n/intl';
import type { Locale } from '@/shared/i18n/locale';
import type { Message } from '@/shared/i18n/message';
import type { TodayImportantItem } from './dashboard-today';

const MAX_EVENTS = 2;

/** Today and tomorrow on Berlin days. */
export function nextEventsWindow(now = Date.now()) {
	const todayKey = berlinDayKey(new Date(now));
	const noon = Date.parse(`${todayKey}T12:00:00.000Z`);
	return {
		from: startOfBerlinDay(new Date(noon)),
		to: endOfBerlinDay(new Date(noon + MS_PER_DAY)),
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
	const { to } = nextEventsWindow(now);
	const base = `/wg/${encodeURIComponent(input.shareCode)}/chores`;
	const clock = dateTimeFormat(input.locale ?? 'de', {
		hour: '2-digit',
		minute: '2-digit',
	});
	// Days and times as on the plan, which shows them in the time zone of the device.
	const today = todayInputValue(new Date(now));
	return input.events
		.flatMap((event) => {
			const start = parseTimestamp(event.startsAt);
			if (start === null || start > to.getTime()) return [];
			const end = parseTimestamp(event.endsAt ?? event.startsAt) ?? start;
			if (event.allDay ? todayInputValue(new Date(end)) < today : end < now) return [];
			const time: string | Message = event.allDay
				? { key: 'home.agenda.allDay' }
				: start <= now
					? { key: 'home.agenda.ongoing' }
					: clock.format(new Date(start));
			const when: Message = {
				key: 'home.agenda.on',
				values: {
					day:
						todayInputValue(eventDateForDisplay(event.startsAt, event.allDay)) > today
							? 'tomorrow'
							: 'today',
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
			return [{ start, item }];
		})
		.sort((a, b) => a.start - b.start)
		.slice(0, MAX_EVENTS)
		.map(({ item }) => item);
}
