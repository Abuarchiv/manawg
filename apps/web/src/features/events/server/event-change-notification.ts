import 'server-only';
import { afterResponse } from '@/core/infra/after-response';
import { dispatchNotificationSafely } from '@/core/notifications/notification-dispatch';
import { MS_PER_DAY } from '@/core/utils/time';
import { expandRecurrence } from '../event-recurrence';

/**
 * When an event stops mattering: its end, or its start when it has none. An all-day event
 * stores its inclusive last day at UTC midnight, so it matters until that day is over.
 */
export function eventRelevantUntil(startsAt: number, endsAt: number | null, allDay: boolean) {
	return (endsAt ?? startsAt) + (allDay ? MS_PER_DAY : 0);
}

/** The starts a change to this event touches; of a series only those within the next day. */
export function affectedStarts(
	event: {
		startsAt: Date;
		endsAt: Date | null;
		allDay: boolean;
		recurrence: string | null;
	},
	zone: string,
): number[] {
	if (event.recurrence === null) return [event.startsAt.getTime()];
	const now = Date.now();
	return expandRecurrence(
		{
			id: '',
			title: '',
			description: null,
			location: null,
			startsAt: event.startsAt.toISOString(),
			endsAt: event.endsAt?.toISOString() ?? null,
			allDay: event.allDay,
			recurrence: event.recurrence,
		},
		// An all-day date matters until its day is over.
		new Date(event.allDay ? now - MS_PER_DAY : now),
		new Date(now + MS_PER_DAY),
		zone,
	).map(({ startsAt }) => Date.parse(startsAt));
}

interface EventChange {
	wg: { id: string; name: string; shareCode: string };
	actor: { memberId: string; name: string };
	/** Omitted when the event is deleted, so the push links to the calendar. */
	eventId?: string | undefined;
	title: string;
	startsAt: string;
	allDay: boolean;
	recurring?: boolean;
	/** Old and new starts; one within a day makes the push urgent. */
	affectedStarts?: readonly number[];
}

/**
 * Tells the other members that an event moved or was cancelled. The push runs after
 * the response, so saving never waits on delivery; the actor is left out.
 */
export function notifyEventChange(event: 'event.moved' | 'event.cancelled', change: EventChange) {
	// Someone with quiet hours still has to hear tonight that tomorrow morning's event is off.
	const now = Date.now();
	const urgent = (change.affectedStarts ?? []).some(
		(startsAt) => startsAt > now - MS_PER_DAY && startsAt - now < MS_PER_DAY,
	);
	afterResponse(() =>
		dispatchNotificationSafely({
			wg: change.wg,
			event,
			payload: {
				eventId: change.eventId,
				title: change.title,
				startsAt: change.startsAt,
				allDay: change.allDay,
				recurring: change.recurring === true,
				actorName: change.actor.name,
			},
			excludeMemberId: change.actor.memberId,
			urgent,
		}),
	);
}

type OccurrenceBody =
	| { action: 'cancel'; occurrenceStartsAt: string }
	| {
			action: 'detach';
			occurrenceStartsAt: string;
			title: string;
			startsAt: string;
			allDay: boolean;
	  };

/**
 * Notifies about a freshly written occurrence change: a cancelled occurrence, or a detached
 * one that moved to another date, time or to/from all-day. Occurrences that are over, moves
 * into the past and title-only edits stay silent.
 */
export function notifyOccurrenceChange(input: {
	body: OccurrenceBody;
	result: { event: { title: string; allDay: boolean }; created: { id: string } | null } | null;
	eventId: string;
	wg: EventChange['wg'];
	actor: EventChange['actor'];
}): void {
	const { body, result, wg, actor } = input;
	if (!result) return;
	const now = Date.now();
	if (body.action === 'cancel') {
		const startsAt = Date.parse(body.occurrenceStartsAt);
		if (eventRelevantUntil(startsAt, null, result.event.allDay) < now) return;
		notifyEventChange('event.cancelled', {
			wg,
			actor,
			eventId: input.eventId,
			title: result.event.title,
			startsAt: body.occurrenceStartsAt,
			allDay: result.event.allDay,
			affectedStarts: [startsAt],
		});
		return;
	}
	const from = Date.parse(body.occurrenceStartsAt);
	const to = Date.parse(body.startsAt);
	if (from === to && body.allDay === result.event.allDay) return;
	if (eventRelevantUntil(to, null, body.allDay) < now) return;
	notifyEventChange('event.moved', {
		wg,
		actor,
		eventId: result.created?.id,
		title: body.title,
		startsAt: body.startsAt,
		allDay: body.allDay,
		affectedStarts: [from, to],
	});
}
