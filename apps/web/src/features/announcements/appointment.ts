import { todayInputValue } from '@/core/utils/local-date';
import { previewBody } from '@/core/utils/preview-body';
import { intlTag } from '@/shared/i18n/intl';
import type { Locale } from '@/shared/i18n/locale';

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

/** The first day a text names ("morgen", "am Samstag"), otherwise today. */
export function dayFromText(text: string, now: Date, locale: Locale): string {
	const relative = new Intl.RelativeTimeFormat(intlTag(locale), { numeric: 'auto' });
	const dayIn = (offset: number) =>
		new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset);
	// The day after tomorrow first: Spanish says it with the word for tomorrow in it.
	const named = [0, 2, 1, 3, 4, 5, 6, 7].find((offset) =>
		[
			relative.format(offset, 'day'),
			// The weekday of today means the one next week.
			...(offset > 0
				? [dayIn(offset).toLocaleDateString(intlTag(locale), { weekday: 'long' })]
				: []),
		].some((name) => new RegExp(`(?<!\\p{L})${name}`, 'iu').test(text)),
	);
	return todayInputValue(dayIn(named ?? 0));
}
