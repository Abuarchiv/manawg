// Apart from appointment.ts, so that showing a post does not load the date detection.
import { todayInputValue } from '@/core/utils/local-date';
import type { Locale } from '@/shared/i18n/locale';
import { parseWhen } from '@/shared/lib/parse-when';
import type { Appointment } from './appointment';

/** The day and time a text names ("morgen 19 Uhr"), otherwise today and the whole day. */
export function appointmentFromText(text: string, now: Date, locale: Locale): Appointment {
	const when = parseWhen(text, now, locale);
	return { day: when?.day ?? todayInputValue(now), time: when?.time ?? '' };
}
