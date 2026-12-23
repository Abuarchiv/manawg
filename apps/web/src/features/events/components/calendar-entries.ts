import type { ChoreOccurrence } from '@/features/events/calendar-grid';
import type { CalendarEvent } from '@/features/events/calendar-page-model';
import { isSameDay, sortByDisplayDate } from '@/features/events/event-display';
import {
	type EventOccurrence,
	eventDateForDisplay,
	eventOverlapsCalendarDay,
	parseRecurrenceRule,
} from '@/features/events/events';

/** One line of the agenda: a date of an event or a chore that is due. */
export type CalendarEntry = {
	key: string;
	startsAt: string;
	allDay: boolean;
} & ({ kind: 'event'; occurrence: EventOccurrence } | { kind: 'chore'; chore: ChoreOccurrence });

/** Events and chores in the order a day reads: whole-day entries first, then by time. */
export function calendarEntries(
	occurrences: readonly EventOccurrence[],
	chores: readonly ChoreOccurrence[],
): CalendarEntry[] {
	return sortByDisplayDate([
		...occurrences.map((occurrence) => ({
			kind: 'event' as const,
			key: `${occurrence.eventId}-${occurrence.startsAt}`,
			startsAt: occurrence.startsAt,
			allDay: occurrence.allDay,
			occurrence,
		})),
		...chores.map((chore) => {
			// A chore is due on a day, not at a time.
			const day = new Date(chore.startsAt);
			day.setHours(0, 0, 0, 0);
			return {
				kind: 'chore' as const,
				key: `chore-${chore.choreId}-${chore.startsAt}`,
				startsAt: day.toISOString(),
				allDay: false,
				chore,
			};
		}),
	]);
}

export function entryDate(entry: CalendarEntry): Date {
	return eventDateForDisplay(entry.startsAt, entry.allDay);
}

export function entriesOfDay(entries: readonly CalendarEntry[], day: Date): CalendarEntry[] {
	return entries.filter((entry) =>
		entry.kind === 'event'
			? eventOverlapsCalendarDay(entry.occurrence, day)
			: isSameDay(entryDate(entry), day),
	);
}

/** Entries of the month that starts at `first`; one that began earlier counts while it still runs. */
export function entriesOfMonth(entries: readonly CalendarEntry[], first: Date): CalendarEntry[] {
	const next = new Date(first.getFullYear(), first.getMonth() + 1, 1);
	return entries.filter((entry) => {
		const date = entryDate(entry);
		if (date >= next) return false;
		return (
			date >= first || (entry.kind === 'event' && eventOverlapsCalendarDay(entry.occurrence, first))
		);
	});
}

/** Days with their entries; what began before `from` is still running and sits on that first day. */
export function groupByDay(
	entries: readonly CalendarEntry[],
	from: Date,
): Array<{ date: Date; entries: CalendarEntry[] }> {
	const days: Array<{ date: Date; entries: CalendarEntry[] }> = [];
	for (const entry of entries) {
		const start = entryDate(entry);
		const date = start < from ? from : start;
		const last = days.at(-1);
		if (last && isSameDay(last.date, date)) last.entries.push(entry);
		else days.push({ date, entries: [entry] });
	}
	return days;
}

/** What comes round every day or week. It is no news, so everything else goes first. */
export function isRoutine(
	entry: CalendarEntry,
	eventsById: ReadonlyMap<string, CalendarEvent>,
): boolean {
	if (entry.kind !== 'event') return false;
	const rule = parseRecurrenceRule(eventsById.get(entry.occurrence.eventId)?.recurrence);
	return rule?.freq === 'DAILY' || rule?.freq === 'WEEKLY';
}

/**
 * The event worth a poster: the first one from `today` on that is not over yet. A routine only
 * gets there when nothing else is planned, and one that has been running for days is not next.
 */
export function posterOccurrence(
	entries: readonly CalendarEntry[],
	eventsById: ReadonlyMap<string, CalendarEvent>,
	today: Date,
	now: string,
): EventOccurrence | undefined {
	const next = entries.filter(
		(entry) =>
			entry.kind === 'event' &&
			entryDate(entry) >= today &&
			(entry.allDay || (entry.occurrence.endsAt ?? entry.startsAt) >= now),
	);
	const chosen = next.find((entry) => !isRoutine(entry, eventsById)) ?? next[0];
	return chosen?.kind === 'event' ? chosen.occurrence : undefined;
}

/** Other events of that day that run while `event` does; one without an end counts at its start. */
export function sameTimeEntries(
	entries: readonly CalendarEntry[],
	event: EventOccurrence,
): CalendarEntry[] {
	if (event.allDay) return [];
	return entries.filter((entry) => {
		if (entry.kind !== 'event' || entry.allDay || entry.occurrence === event) return false;
		const { startsAt, endsAt } = entry.occurrence;
		return (
			isSameDay(new Date(startsAt), new Date(event.startsAt)) &&
			(startsAt === event.startsAt ||
				(startsAt < (event.endsAt ?? event.startsAt) && (endsAt ?? startsAt) > event.startsAt))
		);
	});
}

/** The dates of each routine, in the order the routines first come up. */
export function routineDates(
	entries: readonly CalendarEntry[],
	eventsById: ReadonlyMap<string, CalendarEvent>,
): EventOccurrence[][] {
	const byEvent = new Map<string, EventOccurrence[]>();
	for (const entry of entries) {
		if (entry.kind !== 'event' || !isRoutine(entry, eventsById)) continue;
		const { eventId } = entry.occurrence;
		byEvent.set(eventId, [...(byEvent.get(eventId) ?? []), entry.occurrence]);
	}
	return [...byEvent.values()];
}
