import type { RecurrenceFreq } from '@/features/events/event-recurrence-rule';
import type { Message } from '@/shared/i18n/message';

export interface EventTemplate {
	id: string;
	label: Message;
	title: Message;
	freq: RecurrenceFreq | '';
	allDay: boolean;
}

const template = (
	id: 'birthday' | 'dinner' | 'visit' | 'party' | 'meeting' | 'rubbish' | 'meter' | 'heating',
	freq: RecurrenceFreq | '' = '',
	allDay = false,
): EventTemplate => ({
	id,
	label: { key: `events.create.template.${id}.label` },
	title: { key: `events.create.template.${id}.title` },
	freq,
	allDay,
});

/** Frequent events of a flat. The form only knows the frequency; a BYDAY would have been silently dropped. */
export const EVENT_TEMPLATES = [
	template('birthday', 'YEARLY', true),
	template('dinner'),
	// Guests usually stay for days, and only a whole day shows when they leave.
	template('visit', '', true),
	template('party'),
	template('meeting'),
	template('rubbish', 'WEEKLY'),
	template('meter'),
	template('heating', 'YEARLY', true),
];
