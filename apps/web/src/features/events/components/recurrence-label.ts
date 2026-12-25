import { parseRecurrenceRule, RECURRENCE_OPTIONS } from '@/features/events/events';
import type { Message } from '@/shared/i18n/message';

/** "wöchentlich" for a plain rule; more complex rules only say that the event repeats. */
export function recurrenceLabel(rule: string | null | undefined): Message {
	const parsed = parseRecurrenceRule(rule);
	const simple = parsed && parsed.interval === 1 && parsed.byDay === undefined;
	const option = simple ? RECURRENCE_OPTIONS.find((o) => o.value === parsed.freq) : undefined;
	return option?.label ?? { key: 'events.agenda.recurring' };
}
