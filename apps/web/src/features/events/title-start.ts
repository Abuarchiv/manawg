import type { EventFormValues } from '@/features/events/event-form-values';
import { suggestedStart } from '@/features/events/suggested-start';
import type { Locale } from '@/shared/i18n/locale';
import { parseWhen } from '@/shared/lib/parse-when';
import { toDatetimeLocalValue } from './event-form';

/** What the user has set by hand; the title leaves it alone. */
export interface StartLock {
	day: boolean;
	time: boolean;
}

/**
 * Start the form should show, or null if the title changes nothing. It is only laid over the
 * form's own start, so it is gone as soon as the words are.
 */
export function startFromTitle(
	title: string,
	values: Pick<EventFormValues, 'startsAt' | 'endsAt' | 'allDay'>,
	locked: StartLock,
	now: Date,
	locale: Locale,
): { startsAt: string; titleTime: boolean } | null {
	// An end was set for the start that stands.
	if (!values.startsAt || values.endsAt || (locked.day && locked.time)) return null;
	const when = parseWhen(title, now, locale);
	if (!when) return null;
	const baseDay = values.startsAt.slice(0, 10);
	const day = when.dayNamed && !locked.day ? when.day : baseDay;
	const titleTime = !locked.time && !values.allDay ? when.time : null;
	let time = titleTime ?? values.startsAt.slice(11, 16);
	// Another day alone brings the time that is usual there.
	if (!titleTime && !locked.time && !values.allDay && day !== baseDay) {
		time = toDatetimeLocalValue(suggestedStart(new Date(`${day}T00:00`), now)).slice(11, 16);
	}
	const startsAt = `${day}T${time}`;
	return startsAt === values.startsAt ? null : { startsAt, titleTime: titleTime !== null };
}

/** A day or time chosen by hand: the form's new own start, and what is locked from now on. */
export function editedStart(
	base: string,
	shown: string,
	next: string,
	locked: StartLock,
): { startsAt: string; locked: StartLock } {
	if (next.slice(0, 10) !== shown.slice(0, 10)) {
		return { startsAt: next, locked: { ...locked, day: true } };
	}
	if (next === shown) return { startsAt: base, locked };
	return {
		startsAt: `${base.slice(0, 10)}T${next.slice(11, 16)}`,
		locked: { ...locked, time: true },
	};
}
