import { dayKeyOf } from '@/core/utils/flat-day';
import { todayInputValue } from '@/core/utils/local-date';
import { MS_PER_DAY } from '@/core/utils/time';
import { type CalendarEvent, eventToInput } from '@/features/events/calendar-page-model';
import { sortByDisplayDate } from '@/features/events/event-display';
import {
	type EventOccurrence,
	eventDateForDisplay,
	eventOverlapsCalendarDay,
	expandAgendaRecurrence,
	expandRecurrence,
} from '@/features/events/events';

/** Far enough for the next date of a yearly series. */
const YEAR_MS = 367 * MS_PER_DAY;

/** One date of an event; `rule` says how the event repeats. */
export type EventDate = EventOccurrence & { rule: string | null };

/** The dates the events have in a stretch of time. */
export const datesBetween = (
	events: readonly CalendarEvent[],
	from: Date,
	to: Date,
	zone: string,
): EventDate[] =>
	events.flatMap((event) =>
		expandAgendaRecurrence(eventToInput(event), from, to, zone).map((date) => ({
			...date,
			rule: event.recurrence,
		})),
	);

/** The day an event starts on, as the device sees it (`YYYY-MM-DD`). */
export const dayOf = ({ startsAt, allDay }: Pick<EventOccurrence, 'startsAt' | 'allDay'>) =>
	todayInputValue(eventDateForDisplay(startsAt, allDay));

/** What is on a day, also what began before it and still lasts. */
export const datesOn = (dates: readonly EventDate[], day: string): EventDate[] =>
	sortByDisplayDate(
		dates.filter((date) => eventOverlapsCalendarDay(date, new Date(`${day}T00:00`))),
	);

/**
 * Every date once, on the day it begins; on the first day also what began earlier and still lasts.
 * What was over before that day keeps its own: where the flat is a day ahead of the device, that is
 * still to come.
 */
export function datesByDay(
	dates: readonly EventDate[],
	from: string,
): ReadonlyMap<string, EventDate[]> {
	const first = datesOn(dates, from);
	const days = new Map([[from, first]]);
	for (const date of sortByDisplayDate([...dates])) {
		const day = dayOf(date);
		if (day > from || !first.includes(date)) days.set(day, [...(days.get(day) ?? []), date]);
	}
	if (first.length === 0) days.delete(from);
	return days;
}

/** The date that starts at `start`, or the one on that day after the time of the event was moved. */
export function dateAt(
	event: CalendarEvent,
	start: string,
	zone: string,
): EventOccurrence | undefined {
	const at = Date.parse(start);
	if (Number.isNaN(at)) return undefined;
	const near = expandRecurrence(
		eventToInput(event),
		new Date(at - MS_PER_DAY),
		new Date(at + MS_PER_DAY),
		zone,
	);
	// A series has one date on each day in the flat; on a day of the device there can be two.
	const day = dayKeyOf(new Date(at), zone);
	return (
		near.find((date) => date.startsAt === start) ??
		near.find((date) => dayKeyOf(new Date(date.startsAt), zone) === day)
	);
}

/**
 * The date of an event a sheet is about: the one it was opened on, otherwise the next one.
 * An event that is over shows when it began; that one is no date of the series to change alone.
 */
export function dateOf(
	event: CalendarEvent,
	start: string | undefined,
	now: number,
	zone: string,
): EventOccurrence {
	const input = eventToInput(event);
	return (
		(start && dateAt(event, start, zone)) ||
		expandAgendaRecurrence(input, new Date(now), new Date(now + YEAR_MS), zone)[0] || {
			...input,
			eventId: event.id,
			recurring: false,
			occurrenceIndex: 0,
		}
	);
}
