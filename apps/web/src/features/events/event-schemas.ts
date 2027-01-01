import { z } from 'zod';
import { dayKeyOf } from '@/core/utils/flat-day';
import { MS_PER_DAY } from '@/core/utils/time';
import {
	EVENT_DESCRIPTION_MAX,
	EVENT_LOCATION_MAX,
	EVENT_RECURRENCE_MAX,
	EVENT_TITLE_MAX,
	isEventYearInRange,
} from '@/features/events/event-limits';

/** Field schemas shared by event create (POST) and edit (PATCH). */
export const eventTitleSchema = z.string().trim().min(1).max(EVENT_TITLE_MAX);
export const eventDescriptionSchema = z.string().trim().max(EVENT_DESCRIPTION_MAX).nullable();
export const eventLocationSchema = z.string().trim().max(EVENT_LOCATION_MAX).nullable();
export const eventRecurrenceSchema = z.string().trim().max(EVENT_RECURRENCE_MAX).nullable();
export const eventDateTimeSchema = z
	.string()
	.datetime({ offset: true })
	.refine((value) => isEventYearInRange(new Date(value)));

/**
 * The stored instant of an event time. An all-day event is stored as UTC midnight of its date, so
 * every device shows the same day: the date as written when the sender gave its own offset or that
 * stored form, else the flat's date at the instant.
 */
export function eventInstant(value: string, allDay: boolean, zone: string): Date {
	const instant = new Date(value);
	if (!allDay) return instant;
	const utc = /(Z|[+-]00:?00)$/i.test(value);
	const stored = instant.getTime() % MS_PER_DAY === 0;
	const day = utc && !stored ? dayKeyOf(instant, zone) : value.slice(0, 10);
	return new Date(`${day}T00:00:00Z`);
}
