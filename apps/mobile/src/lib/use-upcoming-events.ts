import { MS_PER_DAY } from '@/core/utils/time';
import { getCalendarDayBounds } from '@/features/events/events';
import { datesBetween } from '~/lib/event-dates';
import { useEvents } from '~/lib/queries';
import { useFlat } from '~/lib/session';
import { useNow, useToday } from '~/lib/use-today';

/** How far the plan looks ahead for events, as on the web. */
const UPCOMING_DAYS = 30;

/** The dates of the next 30 days; one that is over is left out. */
export function useUpcomingEvents() {
	const { timeZone } = useFlat();
	const today = useToday();
	const now = useNow();
	const { start } = getCalendarDayBounds(new Date(today));
	const { end } = getCalendarDayBounds(new Date(today + UPCOMING_DAYS * MS_PER_DAY));
	const query = useEvents(start.toISOString(), end.toISOString());
	return { query, dates: datesBetween(query.data?.events ?? [], new Date(now), end, timeZone) };
}
