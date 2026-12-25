import type { ChoreOccurrence } from '@/features/events/calendar-grid';
import { isSameDay, sortByDisplayDate } from '@/features/events/event-display';
import {
	type EventOccurrence,
	eventDateForDisplay,
	eventOverlapsCalendarDay,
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

function entryDate(entry: CalendarEntry): Date {
	return eventDateForDisplay(entry.startsAt, entry.allDay);
}

export function entriesOfDay(entries: readonly CalendarEntry[], day: Date): CalendarEntry[] {
	return entries.filter((entry) =>
		entry.kind === 'event'
			? eventOverlapsCalendarDay(entry.occurrence, day)
			: isSameDay(entryDate(entry), day),
	);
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
