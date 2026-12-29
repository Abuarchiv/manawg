'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Drawer, DrawerContent, DrawerDescription } from '@/components/ui/drawer';
import { CloseIcon } from '@/components/ui/icons';
import { SheetBar } from '@/components/wg/SheetBar';
import { useWg } from '@/components/wg/WgContextProvider';
import { buildDraftKey, readDraft, removeDraft, writeDraft } from '@/core/offline/drafts';
import type { CreateEventPayload } from '@/features/events/calendar-page-model';
import { EventForm } from '@/features/events/components/EventForm';
import { EventTemplates } from '@/features/events/components/EventTemplates';
import { RecurrenceRow } from '@/features/events/components/RecurrenceRow';
import { EVENING, timePart } from '@/features/events/components/TimeFields';
import { EMPTY_EVENT, useEventForm } from '@/features/events/components/use-event-form';
import type { EventTemplate } from '@/features/events/event-templates';
import {
	formatRecurrenceRule,
	type RecurrenceFreq,
	toDatetimeLocalValue,
} from '@/features/events/events';
import { suggestedStart } from '@/features/events/suggested-start';
import { editedStart, type StartLock, startFromTitle } from '@/features/events/title-start';
import { dateTimeFormat } from '@/shared/i18n/intl';
import type { Locale } from '@/shared/i18n/locale';
import { useMessage } from '@/shared/i18n/message';

const UNLOCKED: StartLock = { day: false, time: false };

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
	const locale = useLocale() as Locale;
	const { wg, identity } = useWg();
	const draftKey = buildDraftKey(wg.shareCode, identity.memberId, 'event');
	const form = useEventForm('event-create', EMPTY_EVENT);
	const { values, change } = form;
	const { title, startsAt, endsAt, allDay } = values;
	// What was set by hand, and whether this draft's reading of the title was turned down.
	const [locked, setLocked] = useState(UNLOCKED);
	const [dismissed, setDismissed] = useState(false);
	// Reading a title takes a frame or more on a phone; typing goes first.
	const readTitle = useDeferredValue(title);
	const fromTitle = useMemo(
		() =>
			dismissed
				? null
				: startFromTitle(readTitle, { startsAt, endsAt, allDay }, locked, new Date(), locale),
		[dismissed, readTitle, startsAt, endsAt, allDay, locked, locale],
	);
	const shown = fromTitle ? { ...values, startsAt: fromTitle.startsAt } : values;
	const [submitting, setSubmitting] = useState(false);
	const [serverError, setServerError] = useState<string | null>(null);
	const stageRef = useRef<HTMLDivElement>(null);
	// The start the form came up with; as long as it stands, another day may bring another time.
	const suggestedRef = useRef('');

	const suggest = (day: Date) => {
		suggestedRef.current = toDatetimeLocalValue(suggestedStart(day));
		return suggestedRef.current;
	};

	function reset(next: typeof values): void {
		form.reset(next);
		setLocked(UNLOCKED);
		setDismissed(false);
	}

	/** A change made in the form, which sees the start as shown. */
	function changeShown(patch: Partial<typeof values>): void {
		if (patch.startsAt !== undefined) {
			const edited = editedStart(startsAt, shown.startsAt, patch.startsAt, locked);
			setLocked(edited.locked);
			change({ ...patch, startsAt: edited.startsAt });
		} else if (patch.endsAt) {
			// The end belongs to the start that shows.
			setLocked({ day: true, time: true });
			change({ ...patch, startsAt: shown.startsAt });
		} else change(patch);
	}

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
		if (!pristine) return;
		const draft = readDraft(draftKey) as Partial<typeof values> | null;
		// A start that has passed in the meantime is of no use.
		reset(
			draft?.startsAt && draft.startsAt > toDatetimeLocalValue(new Date())
				? { ...EMPTY_EVENT, ...draft }
				: { ...values, ...draft, startsAt: suggest(defaultDate), endsAt: '' },
		);
	}, [open, defaultDay]);

	// After the effect above, which has read the draft by then.
	useEffect(() => {
		if (!open) return;
		if (values.title || values.location || values.description) writeDraft(draftKey, { ...values });
		else removeDraft(draftKey);
	}, [open, values, draftKey]);

	function startOn(day: string): string {
		return !fromTitle?.titleTime && startsAt === suggestedRef.current
			? suggest(new Date(`${day}T00:00`))
			: `${day}T${timePart(shown.startsAt) || EVENING}`;
	}

	function applyTemplate(template: EventTemplate): void {
		change({ title: render(template.title), allDay: template.allDay, recurrence: template.freq });
		// The tapped tile makes room for the thing itself; focus must not fall out of the sheet.
		stageRef.current?.focus();
	}

	async function submit(): Promise<void> {
		if (submitting) return;
		setServerError(null);
		const event = form.submission(shown);
		if (!event) return;
		const freq = values.recurrence as RecurrenceFreq | '';
		setSubmitting(true);
		try {
			await onSubmit({
				...event,
				recurrence: freq ? formatRecurrenceRule({ freq, interval: 1 }) : null,
			});
			reset(EMPTY_EVENT);
			removeDraft(draftKey);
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
			<DrawerContent className="overflow-hidden">
				<SheetBar title={t('create.title')} />
				<DrawerDescription className="sr-only">{t('create.description')}</DrawerDescription>
				<EventForm
					idPrefix="event-create"
					values={shown}
					onChange={changeShown}
					startOn={startOn}
					error={form.error}
					serverError={serverError}
					busy={submitting}
					submitLabel={t('create.submit')}
					busyLabel={t('actions.saving')}
					onSubmit={() => void submit()}
					stageRef={stageRef}
					fromTitle={
						fromTitle && (
							<Button
								type="button"
								variant="secondary"
								size="xs"
								className="mb-2 min-h-8 self-start"
								disabled={submitting}
								onClick={() => {
									setDismissed(true);
									// The pill is gone; focus must not fall out of the sheet.
									stageRef.current?.focus();
								}}
							>
								{t('form.fromTitle', {
									when: dateTimeFormat(locale, {
										weekday: 'short',
										day: 'numeric',
										month: 'short',
										...(allDay ? {} : { hour: '2-digit', minute: '2-digit' }),
									}).format(new Date(fromTitle.startsAt)),
								})}
								<span className="sr-only">{t('form.removeSuggestion')}</span>
								<CloseIcon aria-hidden />
							</Button>
						)
					}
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
