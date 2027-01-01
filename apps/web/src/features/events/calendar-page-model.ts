import { dayKeyOf } from '@/core/utils/flat-day';
import type { ChoreOccurrence } from '@/features/events/calendar-grid';
import type { EventInput } from '@/features/events/events';

export interface CalendarEvent {
	id: string;
	title: string;
	description: string | null;
	startsAt: string;
	endsAt: string | null;
	allDay: boolean;
	location: string | null;
	recurrence: string | null;
	/** Absent only on optimistic rows; the API always sends it. */
	createdByMemberId?: string | null;
	updatedAt?: string | undefined;
}

export type CreateEventPayload = Omit<CalendarEvent, 'id' | 'createdByMemberId' | 'updatedAt'>;

export type UpdateEventPayload = CreateEventPayload & { expectedUpdatedAt?: string | undefined };

export interface ChoreSummary {
	id: string;
	title: string;
	nextDueAt: string;
	assignedMemberId?: string | null;
}

export function eventToInput(event: CalendarEvent): EventInput {
	return {
		id: event.id,
		title: event.title,
		description: event.description,
		startsAt: event.startsAt,
		endsAt: event.endsAt,
		allDay: event.allDay,
		location: event.location,
		recurrence: event.recurrence,
	};
}

/** The chores due from `from` to `to`; a chore is due on a day of the flat, not at an instant. */
export function buildChoreOccurrences(
	chores: ChoreSummary[],
	from: Date,
	to: Date,
	zone: string,
): ChoreOccurrence[] {
	return chores
		.map((chore) => ({
			choreId: chore.id,
			title: chore.title,
			startsAt: chore.nextDueAt,
			day: new Date(`${dayKeyOf(new Date(chore.nextDueAt), zone)}T00:00:00`),
			assignedMemberId: chore.assignedMemberId ?? null,
		}))
		.filter(({ day }) => day >= from && day <= to)
		.sort((a, b) => a.startsAt.localeCompare(b.startsAt));
}
