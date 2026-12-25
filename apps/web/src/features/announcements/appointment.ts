import { todayInputValue } from '@/core/utils/local-date';
import { previewBody } from '@/core/utils/preview-body';
import type { Locale } from '@/shared/i18n/locale';
import { parseWhen } from '@/shared/lib/parse-when';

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

/** The calendar entry for a post: its first line names it, a longer text goes along. */
export function appointmentEvent(text: string, appointment: Appointment) {
	const title = previewBody(text.trim().split('\n', 1)[0], TITLE_MAX);
	return {
		title,
		...(title === text.trim() ? {} : { description: text.trim() }),
		allDay: !appointment.time,
		// The calendar keeps whole days as midnight in UTC.
		startsAt: appointment.time
			? appointmentDate(appointment).toISOString()
			: `${appointment.day}T00:00:00.000Z`,
	};
}

/** The day and time a text names ("morgen 19 Uhr"), otherwise today and the whole day. */
export function appointmentFromText(text: string, now: Date, locale: Locale): Appointment {
	const when = parseWhen(text, now, locale);
	return { day: when?.day ?? todayInputValue(now), time: when?.time ?? '' };
}
