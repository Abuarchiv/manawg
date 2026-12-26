import { useState } from 'react';
import type { EventFormValues } from '@/features/events/event-form-values';
import { validateEventForm } from '@/features/events/events';
import { useMessage } from '@/shared/i18n/message';

type EventErrorField = 'title' | 'startsAt' | 'endsAt';

export interface EventFormError {
	field: EventErrorField;
	text: string;
}

export const EMPTY_EVENT: EventFormValues = {
	title: '',
	description: '',
	startsAt: '',
	endsAt: '',
	allDay: false,
	location: '',
	recurrence: '',
};

/** Values and the message under a field, the same for a new and an existing event. */
export function useEventForm(idPrefix: string, initial: EventFormValues) {
	const render = useMessage();
	const [values, setValues] = useState(initial);
	const [error, setError] = useState<EventFormError | null>(null);

	function change(patch: Partial<EventFormValues>): void {
		setValues((current) => ({ ...current, ...patch }));
		const timesChanged = 'startsAt' in patch || 'endsAt' in patch || 'allDay' in patch;
		setError((current) =>
			(current?.field === 'title' ? 'title' in patch : timesChanged) ? null : current,
		);
	}

	function reset(next: EventFormValues): void {
		setValues(next);
		setError(null);
	}

	/** The event as the API takes it, or null after pointing at the field that is wrong. */
	function submission(current = values) {
		const checked = validateEventForm(current);
		if (!checked.ok) {
			setError({ field: checked.field, text: render(checked.error) });
			focusField(idPrefix, checked.field);
			return null;
		}
		setError(null);
		return {
			title: current.title.trim(),
			description: current.description.trim() || null,
			startsAt: checked.startsAt.toISOString(),
			endsAt: checked.endsAt ? checked.endsAt.toISOString() : null,
			allDay: current.allDay,
			location: current.location.trim() || null,
		};
	}

	return { values, error, change, reset, submission };
}

/**
 * Focuses the wrong field, then brings the message below it into view once it has rendered. A timed
 * event ends with a time, an all-day one with a date.
 */
function focusField(idPrefix: string, field: EventErrorField): void {
	const ids = { title: ['title'], startsAt: ['start'], endsAt: ['end-time', 'end'] }[field];
	const input = ids
		.map((id) => document.getElementById(`${idPrefix}-${id}`))
		.find((candidate) => candidate !== null);
	input?.focus();
	requestAnimationFrame(() => {
		document.getElementById(`${idPrefix}-error`)?.scrollIntoView({ block: 'nearest' });
	});
}
