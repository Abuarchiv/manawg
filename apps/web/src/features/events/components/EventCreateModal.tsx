'use client';

import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import { Drawer, DrawerContent, DrawerDescription } from '@/components/ui/drawer';
import type { CreateEventPayload } from '@/features/events/calendar-page-model';
import { EventForm } from '@/features/events/components/EventForm';
import { EVENT_SHEET, EventSheetBar } from '@/features/events/components/EventStage';
import { type EventTemplate, EventTemplates } from '@/features/events/components/EventTemplates';
import { RecurrenceRow } from '@/features/events/components/RecurrenceRow';
import { EVENING, timePart } from '@/features/events/components/TimeFields';
import { EMPTY_EVENT, useEventForm } from '@/features/events/components/use-event-form';
import {
	formatRecurrenceRule,
	type RecurrenceFreq,
	toDatetimeLocalValue,
} from '@/features/events/events';
import { suggestedStart } from '@/features/events/suggested-start';
import { useMessage } from '@/shared/i18n/message';

export function EventCreateModal({
	open,
	onClose,
	onSubmit,
	defaultDate,
}: {
	open: boolean;
	onClose: () => void;
	onSubmit: (payload: CreateEventPayload) => Promise<void>;
	defaultDate: Date;
}) {
	const t = useTranslations('events');
	const render = useMessage();
	const form = useEventForm('event-create', EMPTY_EVENT);
	const { values, change } = form;
	const [submitting, setSubmitting] = useState(false);
	const [serverError, setServerError] = useState<string | null>(null);
	const stageRef = useRef<HTMLDivElement>(null);
	// The start the form came up with; as long as it stands, another day may bring another time.
	const suggestedRef = useRef('');

	const suggest = (day: Date) => {
		suggestedRef.current = toDatetimeLocalValue(suggestedStart(day));
		return suggestedRef.current;
	};

	const defaultDay = defaultDate.getTime();
	// By time value: the page hands over a new Date object with every render, and a run in between
	// would take back the message of a failed save.
	// biome-ignore lint/correctness/useExhaustiveDependencies: prefill only on open or a new day, not on every keystroke.
	useEffect(() => {
		if (!open) return;
		setServerError(null);
		// An untouched draft follows the newly chosen day, a started one is kept.
		const untouched = { ...values, startsAt: '' };
		const pristine = Object.values(untouched).every((value) => !value);
		if (pristine) form.reset({ ...values, startsAt: suggest(defaultDate) });
	}, [open, defaultDay]);

	function startOn(day: string): string {
		return values.startsAt === suggestedRef.current
			? suggest(new Date(`${day}T00:00`))
			: `${day}T${timePart(values.startsAt) || EVENING}`;
	}

	function applyTemplate(template: EventTemplate): void {
		change({ title: render(template.title), allDay: template.allDay, recurrence: template.freq });
		// The tapped tile makes room for the thing itself; focus must not fall out of the sheet.
		stageRef.current?.focus();
	}

	async function submit(): Promise<void> {
		if (submitting) return;
		setServerError(null);
		const event = form.submission();
		if (!event) return;
		const freq = values.recurrence as RecurrenceFreq | '';
		setSubmitting(true);
		try {
			await onSubmit({
				...event,
				recurrence: freq ? formatRecurrenceRule({ freq, interval: 1 }) : null,
			});
			form.reset(EMPTY_EVENT);
		} catch (error) {
			setServerError(error instanceof Error ? error.message : t('create.saveFailed'));
		} finally {
			setSubmitting(false);
		}
	}

	return (
		<Drawer
			open={open}
			onOpenChange={(next) => {
				if (!next && !submitting) onClose();
			}}
		>
			<DrawerContent className={EVENT_SHEET}>
				<EventSheetBar title={t('create.title')} />
				<DrawerDescription className="sr-only">{t('create.description')}</DrawerDescription>
				<EventForm
					idPrefix="event-create"
					values={values}
					onChange={change}
					startOn={startOn}
					error={form.error}
					serverError={serverError}
					busy={submitting}
					submitLabel={t('create.submit')}
					busyLabel={t('actions.saving')}
					onSubmit={() => void submit()}
					stageRef={stageRef}
					templates={<EventTemplates onPick={applyTemplate} disabled={submitting} />}
					recurrence={
						<RecurrenceRow
							id="event-recurrence"
							value={values.recurrence}
							onChange={(recurrence) => change({ recurrence })}
							disabled={submitting}
						/>
					}
				/>
			</DrawerContent>
		</Drawer>
	);
}
