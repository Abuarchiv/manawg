import { previewBody } from '@/core/utils/preview-body';
import { EVENT_DESCRIPTION_MAX } from '@/shared/lib/limits';

/** `YYYY-MM-DD`, and `HH:MM` unless it lasts the whole day. */
export interface Appointment {
	day: string;
	time: string;
}

/**
 * A post carries its appointment as its last line, so it also reads well where only the text
 * goes: in a push message or a copy. One order for all languages, because a flat shares its posts.
 */
const LAST_LINE = /\n(\d{2})\.(\d{2})\.(\d{4})(?:, (\d{2}:\d{2}))?$/;

const TITLE_MAX = 80;

/** Start in local time; midnight for a whole day. */
export function appointmentDate({ day, time }: Appointment): Date {
	return new Date(`${day}T${time || '00:00'}`);
}

export function withAppointment(text: string, appointment: Appointment | null): string {
	if (!appointment) return text;
	const day = appointment.day.split('-').reverse().join('.');
	return `${text}\n${appointment.time ? `${day}, ${appointment.time}` : day}`;
}

export function splitAppointment(content: string): {
	text: string;
	appointment: Appointment | null;
} {
	const match = LAST_LINE.exec(content);
	if (match) {
		const [line, day, month, year, time = ''] = match;
		const appointment = { day: `${year}-${month}-${day}`, time };
		// Browsers read 31.02. as a day in March.
		if (appointmentDate(appointment).getDate() === Number(day)) {
			return { text: content.slice(0, -line.length).trimEnd(), appointment };
		}
	}
	return { text: content, appointment: null };
}

/** A message can be longer than a calendar entry holds; a halved emoji at the cut goes too. */
function eventDescription(text: string): string {
	if (text.length <= EVENT_DESCRIPTION_MAX) return text;
	return `${text.slice(0, EVENT_DESCRIPTION_MAX - 1).replace(/[\uD800-\uDBFF]$/, '')}…`;
}

/** The calendar entry for a post: its first line names it, a longer text goes along. */
export function appointmentEvent(text: string, appointment: Appointment) {
	const title = previewBody(text.trim().split('\n', 1)[0], TITLE_MAX);
	return {
		title,
		...(title === text.trim() ? {} : { description: eventDescription(text.trim()) }),
		allDay: !appointment.time,
		// The calendar keeps whole days as midnight in UTC.
		startsAt: appointment.time
			? appointmentDate(appointment).toISOString()
			: `${appointment.day}T00:00:00.000Z`,
	};
}
