import { useLocale, useTranslations } from 'next-intl';
import { type RefObject, useEffect, useRef, useState } from 'react';
import { DrawerDescription } from '@/components/ui/drawer';
import { useWg } from '@/components/wg/WgContextProvider';
import type { CalendarEvent, UpdateEventPayload } from '@/features/events/calendar-page-model';
import { EventForm } from '@/features/events/components/EventForm';
import { type EventScope, EventScopeSwitch } from '@/features/events/components/EventScopeSwitch';
import {
	KEEP_EXISTING_RECURRENCE,
	RecurrenceRow,
} from '@/features/events/components/RecurrenceRow';
import { useEventForm } from '@/features/events/components/use-event-form';
import {
	type EventFormValues,
	eventFormValues,
	rebaseEventForm,
} from '@/features/events/event-form-values';
import { type EventOccurrence, parseRecurrenceRule } from '@/features/events/events';
import { shiftedSeriesRule } from '@/features/events/recurrence-shift';
import { dateTimeFormat } from '@/shared/i18n/intl';
import { dayMonthOptions, type Locale } from '@/shared/i18n/locale';

/** What the form starts from: the series, or the opened date with whatever the series says now. */
const startingValues = (event: CalendarEvent, occurrence: EventOccurrence | null) =>
	occurrence
		? eventFormValues({ ...event, startsAt: occurrence.startsAt, endsAt: occurrence.endsAt }, null)
		: eventFormValues(event, event.recurrence);

/** Changes an event; of a series first only the opened date. */
export function EventEditForm({
	event,
	occurrence,
	saving,
	error,
	dirtyRef,
	onSave,
	onScopeChange,
}: {
	event: CalendarEvent;
	/** The opened date of a series, null for a single event or a series opened as a whole. */
	occurrence: EventOccurrence | null;
	saving: boolean;
	error: string | null;
	/** Tells the sheet whether closing it would lose something. */
	dirtyRef: RefObject<boolean>;
	/** `occurrence` is set when only that date changes. */
	onSave: (payload: UpdateEventPayload, occurrence: EventOccurrence | null) => void;
	/** A message about the last attempt does not belong to the other scope. */
	onScopeChange: () => void;
}) {
	const t = useTranslations('events');
	const locale = useLocale() as Locale;
	const { wg, members } = useWg();
	const stageRef = useRef<HTMLDivElement>(null);
	const [scope, setScope] = useState<EventScope>(occurrence ? 'occurrence' : 'series');
	const only = scope === 'occurrence' ? occurrence : null;
	const [base, setBase] = useState<{ event: CalendarEvent; values: EventFormValues }>(() => ({
		event,
		values: startingValues(event, only),
	}));
	const form = useEventForm('event-edit', base.values);
	const { values, change, reset } = form;

	// The button that opened the form is gone.
	useEffect(() => stageRef.current?.focus(), []);

	// A newer version after a conflict: keep what was typed, take the rest from the newer version.
	if (base.event !== event) {
		const latest = startingValues(event, only);
		setBase({ event, values: latest });
		reset(rebaseEventForm(base.values, latest, values));
	}

	const dirty = (Object.keys(values) as Array<keyof EventFormValues>).some(
		(key) => values[key] !== base.values[key],
	);
	useEffect(() => {
		dirtyRef.current = dirty;
		return () => {
			dirtyRef.current = false;
		};
	}, [dirty, dirtyRef]);

	function chooseScope(next: EventScope): void {
		const nextValues = startingValues(event, next === 'occurrence' ? occurrence : null);
		setScope(next);
		setBase({ event, values: nextValues });
		reset(nextValues);
		onScopeChange();
	}

	function submit(): void {
		const submission = form.submission();
		if (saving || !submission) return;
		onSave(
			{
				...submission,
				recurrence: only
					? null
					: shiftedSeriesRule(
							values.recurrence.trim(),
							event.startsAt,
							new Date(submission.startsAt),
							submission.allDay,
							wg.timeZone,
							event.allDay,
						),
				...(event.updatedAt ? { expectedUpdatedAt: event.updatedAt } : {}),
			},
			only,
		);
	}

	const rule = parseRecurrenceRule(values.recurrence);
	const plain =
		rule !== null && rule.interval === 1 && !rule.byDay && !rule.count && rule.until === undefined;

	return (
		<EventForm
			idPrefix="event-edit"
			values={values}
			onChange={change}
			error={form.error}
			serverError={error}
			busy={saving}
			submitLabel={t('actions.save')}
			busyLabel={t('actions.saving')}
			onSubmit={submit}
			stageRef={stageRef}
			person={members.find(({ id }) => id === event.createdByMemberId)?.name}
			startsSeries={!only && event.recurrence !== null}
			scope={
				occurrence ? (
					<EventScopeSwitch
						scope={scope}
						dateLabel={dateTimeFormat(locale, {
							weekday: 'short',
							...dayMonthOptions(locale),
							...(occurrence.allDay ? { timeZone: 'UTC' } : {}),
						}).format(new Date(occurrence.startsAt))}
						disabled={saving}
						onChange={chooseScope}
					/>
				) : (
					event.recurrence && (
						<DrawerDescription className="pb-4">{t('edit.wholeSeries')}</DrawerDescription>
					)
				)
			}
			recurrence={
				!only && (
					<RecurrenceRow
						id="event-edit-recurrence"
						value={values.recurrence ? (plain ? rule.freq : KEEP_EXISTING_RECURRENCE) : ''}
						onChange={(value) => {
							if (value !== KEEP_EXISTING_RECURRENCE)
								change({ recurrence: value && `FREQ=${value}` });
						}}
						disabled={saving}
					/>
				)
			}
		/>
	);
}
