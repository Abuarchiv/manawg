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

export function buildChoreOccurrences(
	chores: ChoreSummary[],
	from: Date,
	to: Date,
): ChoreOccurrence[] {
	const fromMs = from.getTime();
	const toMs = to.getTime();
	return chores
		.filter((chore) => {
			const ts = Date.parse(chore.nextDueAt);
			return ts >= fromMs && ts <= toMs;
		})
		.map((chore) => ({
			choreId: chore.id,
			title: chore.title,
			startsAt: chore.nextDueAt,
			assignedMemberId: chore.assignedMemberId ?? null,
		}))
		.sort((a, b) => a.startsAt.localeCompare(b.startsAt));
}
