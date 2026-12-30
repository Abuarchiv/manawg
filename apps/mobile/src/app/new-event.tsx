import { useQueryClient } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { type ReactNode, useDeferredValue, useRef, useState } from 'react';
import { ScrollView, type TextInputInstance, View } from 'react-native';
import { todayInputValue } from '@/core/utils/local-date';
import { MS_PER_DAY } from '@/core/utils/time';
import type { CalendarEvent } from '@/features/events/calendar-page-model';
import {
	type EventFormValues,
	eventEditValues,
	rebaseEventForm,
} from '@/features/events/event-form-values';
import {
	EVENT_DESCRIPTION_MAX,
	EVENT_LOCATION_MAX,
	EVENT_TITLE_MAX,
} from '@/features/events/event-limits';
import { EVENT_TEMPLATES } from '@/features/events/event-templates';
import {
	type EventOccurrence,
	parseRecurrenceRule,
	RECURRENCE_OPTIONS,
	toDatetimeLocalValue,
	validateEventForm,
} from '@/features/events/events';
import { shiftedSeriesRule } from '@/features/events/recurrence-shift';
import { suggestedStart } from '@/features/events/suggested-start';
import { editedStart, type StartLock, startFromTitle } from '@/features/events/title-start';
import { dateTimeFormat } from '@/shared/i18n/intl';
import { eventThing } from '@/shared/things';
import { SheetFallback } from '~/components/expense-sheet';
import { Glyph } from '~/components/glyph';
import { MonthPicker } from '~/components/month-picker';
import { RowSwitch } from '~/components/row-switch';
import { Fold } from '~/components/section-head';
import { SHEET_BODY, Sheet } from '~/components/sheet';
import { useSnackbar } from '~/components/snackbar';
import { ThingTile } from '~/components/thing';
import { clock, TimePicker } from '~/components/time-picker';
import { TimeZoneNotice } from '~/components/time-zone-notice';
import { Button, Chip, ErrorText, Field, Labelled, Row, Typography } from '~/components/ui';
import { useKeepEntries } from '~/lib/confirm';
import { opening, plannedDay } from '~/lib/day-label';
import { dateAt, dayOf } from '~/lib/event-dates';
import { errorFeedback } from '~/lib/haptics';
import { locale, useT } from '~/lib/i18n';
import { flatKey, useEvent } from '~/lib/queries';
import { useFlat } from '~/lib/session';
import { FACE, useColors } from '~/lib/theme';
import { useEventActions } from '~/lib/use-event-actions';
import { useIsOpen } from '~/lib/use-is-open';
import { useNow } from '~/lib/use-today';

const UNLOCKED: StartLock = { day: false, time: false };
/** Where an event goes that stops lasting all day. */
const EVENING = '19:00';

/** The halves of the `YYYY-MM-DDTHH:mm` the form keeps; both are empty while there is none. */
const dayPart = (value: string) => value.slice(0, 10);
const timePart = (value: string) => value.slice(11);
const wall = (value: string) => Date.parse(`${value}Z`);
const fromWall = (ms: number) => new Date(ms).toISOString().slice(0, 16);
const dayAfter = (day: string) => dayPart(fromWall(wall(`${day}T00:00`) + MS_PER_DAY));

/** The end lies on the day after the start because its time is earlier. */
const isOvernight = ({ startsAt, endsAt }: EventFormValues) =>
	dayPart(endsAt) === dayAfter(dayPart(startsAt)) && timePart(endsAt) < timePart(startsAt);

const suggestedOn = (day: string) => toDatetimeLocalValue(suggestedStart(new Date(`${day}T00:00`)));

/** None for a rule the form cannot express; that one stays as it is until another is chosen. */
function repeatsOf(recurrence: string) {
	const rule = parseRecurrenceRule(recurrence);
	const isPlain =
		rule?.interval === 1 && !rule.byDay && rule.count === undefined && rule.until === undefined;
	return RECURRENCE_OPTIONS.find(({ value }) =>
		rule ? isPlain && value === rule.freq : value === '',
	);
}

const titleDay = dateTimeFormat(locale, { weekday: 'short', day: 'numeric', month: 'short' });

/** A new event, or with an `id` the change of one; `start` is the date of a series it was opened on. */
export default function EventForm() {
	const { id, start, day } = useLocalSearchParams<{ id?: string; start?: string; day?: string }>();
	return id ? <ChangeEvent key={id} id={id} start={start} /> : <Form key={day} day={day} />;
}

function ChangeEvent({ id, start }: { id: string; start: string | undefined }) {
	const t = useT();
	const { timeZone } = useFlat();
	const query = useEvent(id);
	const event = query.data?.event;
	const [date] = useState(() => {
		const opened = event && start ? dateAt(event, start, timeZone) : undefined;
		return opened?.recurring ? opened : null;
	});
	// Somebody can delete it meanwhile; what was entered stays on the form.
	const [opened] = useState(event);
	if (opened) return <Form event={opened} date={date} />;
	return (
		<Sheet title={t('events.edit.titleEdit')} close={t('native.cancel')}>
			<View style={SHEET_BODY}>
				<SheetFallback
					queries={[query]}
					lead={{ key: 'events.load.events' }}
					gone="events.errors.gone"
				/>
			</View>
		</Sheet>
	);
}

function Form({
	day,
	event,
	date: opened = null,
}: {
	/** The day a new event is for. */
	day?: string | undefined;
	event?: CalendarEvent;
	date?: EventOccurrence | null;
}) {
	const t = useT();
	const router = useRouter();
	const flat = useFlat();
	const client = useQueryClient();
	const colors = useColors();
	const show = useSnackbar();
	const isOpen = useIsOpen();
	const now = useNow();
	const { create, update, changeDate, busy } = useEventActions();
	const titleField = useRef<TextInputInstance>(null);
	const [date, setDate] = useState(opened);
	const [alone, setAlone] = useState(true);
	/** The date that is changed alone; null for the whole series and for a single event. */
	const only = alone ? date : null;
	// The version the form was opened on, so the server can tell that somebody else changed the
	// event meanwhile; after that refusal it is the current one, and what was entered stays.
	const [base, setBase] = useState<{ event?: CalendarEvent; values: EventFormValues }>(() =>
		event
			? { event, values: eventEditValues(event, date) }
			: {
					values: {
						title: '',
						description: '',
						startsAt: suggestedOn(day ?? todayInputValue()),
						endsAt: '',
						allDay: false,
						location: '',
						recurrence: '',
					},
				},
	);
	const [values, setValues] = useState(base.values);
	// What was set by hand; the title leaves it alone.
	const [locked, setLocked] = useState(UNLOCKED);
	const [dismissed, setDismissed] = useState(false);
	/** Another end time decides again on which day the end is; one picked by hand stays. */
	const [overnight, setOvernight] = useState(() => isOvernight(base.values));
	const [problem, setProblem] = useState<{ field: string; text: string } | null>(null);

	// Typing goes first; the day in the title is read right after.
	const readTitle = useDeferredValue(values.title);
	const fromTitle =
		event || dismissed ? null : startFromTitle(readTitle, values, locked, new Date(now), locale);
	const shown = fromTitle ? { ...values, startsAt: fromTitle.startsAt } : values;
	const { title, startsAt, endsAt, allDay, recurrence } = shown;
	const startDay = dayPart(startsAt);
	const startTime = timePart(startsAt);
	const endDay = dayPart(endsAt);
	const endTime = timePart(endsAt);
	const changed = (Object.keys(values) as (keyof EventFormValues)[]).some(
		(key) => values[key] !== base.values[key],
	);
	useKeepEntries(!busy && changed);

	/** A change made in the form, which sees the start as it is shown. */
	function change(patch: Partial<EventFormValues>) {
		setProblem(null);
		if (patch.startsAt !== undefined) {
			const edited = editedStart(values.startsAt, startsAt, patch.startsAt, locked);
			setLocked(edited.locked);
			setValues({ ...values, ...patch, startsAt: edited.startsAt });
		} else if (patch.endsAt) {
			// The end belongs to the start that shows.
			setLocked({ day: true, time: true });
			setValues({ ...values, ...patch, startsAt });
		} else setValues({ ...values, ...patch });
	}

	/** The end keeps its distance to the start. */
	function moveStart(next: string) {
		if (!endsAt) return change({ startsAt: next });
		const moved = { startsAt: next, endsAt: fromWall(wall(endsAt) + wall(next) - wall(startsAt)) };
		if (endDay === startDay) setOvernight(isOvernight({ ...values, ...moved }));
		change(moved);
	}

	function pickDay(next: string) {
		// Until a time is chosen, another day brings the one that is usual there.
		const suggests = !event && !locked.time && !fromTitle?.titleTime;
		moveStart(`${next}T${suggests ? timePart(suggestedOn(next)) : startTime}`);
	}

	function pickEndTime(time: string) {
		const from = overnight || !endDay ? startDay : endDay;
		// Until two, after a start at eight in the evening, is in the night after.
		const later = from === startDay && time < startTime;
		setOvernight(later);
		change({ endsAt: `${later ? dayAfter(startDay) : from}T${time}` });
	}

	function pickEndDay(next: string) {
		setOvernight(false);
		const none = next === startDay && (allDay || !endTime);
		change({ endsAt: none ? '' : `${next}T${endTime || startTime}` });
	}

	function toggleAllDay() {
		const midnight = allDay && startTime === '00:00';
		change({
			allDay: !allDay,
			...(midnight ? { startsAt: `${startDay}T${EVENING}` } : {}),
			...(midnight && endDay === startDay ? { endsAt: '' } : {}),
		});
	}

	function pickScope(next: boolean) {
		if (busy || !base.event || next === alone) return;
		const fresh = eventEditValues(base.event, next ? date : null);
		setAlone(next);
		setBase({ event: base.event, values: fresh });
		// The words that were typed stay; day and time are those of the date or of the series.
		const { title, location, description } = rebaseEventForm(base.values, fresh, values);
		setValues({ ...fresh, title, location, description });
		setOvernight(isOvernight(fresh));
		setProblem(null);
	}

	const cached = (eventId: string) =>
		client.getQueryData<{ event: CalendarEvent | null }>([...flatKey(flat, 'events'), eventId])
			?.event;

	async function save() {
		show(null);
		const checked = validateEventForm(shown);
		if (!checked.ok) {
			errorFeedback();
			setProblem({ field: checked.field, text: t(checked.error) });
			// Focus also scrolls the field into view.
			if (checked.field === 'title') titleField.current?.focus();
			return;
		}
		if (event && !changed) return router.back();
		setProblem(null);
		const fields = {
			title: title.trim(),
			description: values.description.trim() || null,
			startsAt: checked.startsAt.toISOString(),
			endsAt: checked.endsAt?.toISOString() ?? null,
			allDay,
			location: values.location.trim() || null,
		};
		const stored = base.event;
		const version = stored?.updatedAt ? { expectedUpdatedAt: stored.updatedAt } : {};
		const refusal = !stored
			? await create({ ...fields, recurrence: recurrence || null })
			: only
				? await changeDate(stored, only.startsAt, { ...fields, ...version })
				: await update(stored, {
						...fields,
						recurrence: shiftedSeriesRule(
							recurrence,
							stored.startsAt,
							checked.startsAt,
							allDay,
							flat.timeZone,
							stored.allDay,
						),
						...version,
					});
		if (!refusal) {
			if (isOpen()) {
				// The sheet it was opened from is about a date the series no longer has.
				const saved = date && stored && cached(stored.id);
				if (only || (saved && !dateAt(saved, date.startsAt, flat.timeZone))) router.dismiss(2);
				else router.back();
			}
			return show({ text: t(stored ? 'events.toast.changed' : 'events.toast.saved') });
		}
		if (!isOpen()) return show({ text: t(refusal.text) });
		const latest = stored && refusal.code === 'event_changed' && cached(stored.id);
		if (latest) {
			// The date may start or end at another time now.
			const current = date && (dateAt(latest, date.startsAt, flat.timeZone) ?? date);
			const fresh = eventEditValues(latest, only && current);
			setDate(current);
			// What was typed while it was saving counts as well.
			setValues((entered) => rebaseEventForm(base.values, fresh, entered));
			setOvernight(isOvernight(rebaseEventForm(base.values, fresh, values)));
			setBase({ event: latest, values: fresh });
		}
		setProblem({ field: 'form', text: t(refusal.text) });
	}

	const textOf = (field: string) => (problem?.field === field ? problem.text : null);
	const repeats = repeatsOf(recurrence);
	const recognised =
		fromTitle &&
		t('events.form.fromTitle', {
			when: [titleDay.format(new Date(startsAt)), ...(allDay ? [] : [clock(startTime)])].join(', '),
		});
	const place = (
		<>
			<Field
				label={t('events.form.location')}
				placeholder={t('events.form.locationPlaceholder')}
				value={values.location}
				onChangeText={(location) => change({ location })}
				maxLength={EVENT_LOCATION_MAX}
			/>
			<Field
				label={t('events.form.note')}
				value={values.description}
				onChangeText={(description) => change({ description })}
				maxLength={EVENT_DESCRIPTION_MAX}
				multiline
				style={{ minHeight: 88, maxHeight: 220, paddingVertical: 12, textAlignVertical: 'top' }}
			/>
		</>
	);

	return (
		<Sheet
			title={t(event ? 'events.edit.titleEdit' : 'events.create.title')}
			close={t('native.cancel')}
			footer={
				<View style={{ gap: 12 }}>
					<ErrorText>{textOf('form')}</ErrorText>
					<Button
						size="large"
						label={t(event ? 'events.actions.save' : 'events.create.submit')}
						incomplete={!title.trim()}
						busy={busy}
						onPress={() => void save()}
					/>
				</View>
			}
		>
			<ScrollView
				keyboardShouldPersistTaps="handled"
				keyboardDismissMode="on-drag"
				contentContainerStyle={SHEET_BODY}
			>
				<Field
					ref={titleField}
					label={t('events.form.title')}
					placeholder={t('events.form.titlePlaceholder')}
					value={values.title}
					onChangeText={(next) => change({ title: next })}
					maxLength={EVENT_TITLE_MAX}
					returnKeyType="done"
					autoFocus={!event}
					error={textOf('title')}
				/>
				{!event && !title.trim() ? (
					<Labelled label={t('events.create.templates')}>
						<View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
							{EVENT_TEMPLATES.map((template) => {
								const name = t(template.title);
								return (
									<Button
										key={template.id}
										variant="secondary"
										label={t(template.label)}
										leading={
											<ThingTile
												thing={eventThing(name, locale)}
												size={FACE.picture + 4}
												glyph="calendar"
											/>
										}
										onPress={() =>
											change({
												title: name,
												allDay: template.allDay,
												recurrence: template.freq && `FREQ=${template.freq}`,
											})
										}
									/>
								);
							})}
						</View>
					</Labelled>
				) : null}
				{date ? (
					<Labelled label={t('events.edit.scopeLegend')}>
						<Choices>
							<Chip
								label={t('events.edit.scopeOccurrence', {
									date: titleDay.format(new Date(`${dayOf(date)}T12:00`)),
								})}
								selected={only !== null}
								onPress={() => pickScope(true)}
							/>
							<Chip
								label={t('events.edit.scopeSeries')}
								selected={only === null}
								onPress={() => pickScope(false)}
							/>
						</Choices>
					</Labelled>
				) : null}
				{recognised ? (
					<Button
						variant="secondary"
						label={recognised}
						accessibilityLabel={`${recognised}, ${t('events.form.removeSuggestion')}`}
						leading={<Glyph name="close" size={14} color={colors.foreground} />}
						onPress={() => setDismissed(true)}
						style={{ alignSelf: 'flex-start' }}
					/>
				) : null}
				{/* These have an answer already: the row says it, a tap changes it. */}
				<View>
					<Fold
						field
						title={t(event?.recurrence && !only ? 'events.form.seriesFrom' : 'events.form.date')}
						aside={opening(plannedDay(startDay, now))}
					>
						<MonthPicker value={startDay} onChange={pickDay} />
					</Fold>
					<Row checked={allDay} onPress={toggleAllDay}>
						<Typography style={{ flex: 1 }}>{t('events.form.allDay')}</Typography>
						<RowSwitch value={allDay} />
					</Row>
					{allDay ? null : (
						<>
							<Fold field title={t('events.form.time')} aside={clock(startTime)}>
								<TimePicker
									value={startTime}
									from={startTime}
									onChange={(time) => moveStart(`${startDay}T${time}`)}
								/>
							</Fold>
							<Fold
								field
								title={t('events.form.end')}
								{...(endTime ? { aside: clock(endTime) } : {})}
							>
								<TimePicker value={endTime} from={startTime} onChange={pickEndTime} />
								{endTime ? (
									<Button
										variant="secondary"
										label={t('events.form.removeEnd')}
										onPress={() => {
											setOvernight(false);
											change({ endsAt: '' });
										}}
										style={{ alignSelf: 'flex-start' }}
									/>
								) : null}
							</Fold>
							<TimeZoneNotice />
						</>
					)}
					<Fold
						field
						title={t('events.form.endDate')}
						aside={
							endDay && endDay !== startDay
								? opening(plannedDay(endDay, now))
								: t('events.form.sameDay')
						}
					>
						<MonthPicker value={endDay || startDay} min={startDay} onChange={pickEndDay} />
					</Fold>
					<ErrorText>{textOf('startsAt') ?? textOf('endsAt')}</ErrorText>
					{only ? null : (
						<Fold
							field
							title={t('events.recurrence.label')}
							aside={repeats ? t(repeats.label) : t('events.recurrence.existing')}
						>
							<Choices>
								{RECURRENCE_OPTIONS.map((option) => (
									<Chip
										key={option.value}
										label={t(option.label)}
										selected={option === repeats}
										onPress={() =>
											change({
												// The rule it had also knows the dates that were taken out.
												recurrence:
													option === repeatsOf(base.values.recurrence)
														? base.values.recurrence
														: option.value && `FREQ=${option.value}`,
											})
										}
									/>
								))}
							</Choices>
						</Fold>
					)}
					{base.values.location || base.values.description ? null : (
						<Fold field title={t('events.form.moreHint')}>
							<View style={{ gap: 20, paddingTop: 8 }}>{place}</View>
						</Fold>
					)}
				</View>
				{base.values.location || base.values.description ? place : null}
			</ScrollView>
		</Sheet>
	);
}

/** Chips of which one is chosen. */
function Choices({ children }: { children: ReactNode }) {
	return (
		<View
			accessibilityRole="radiogroup"
			style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingBottom: 8 }}
		>
			{children}
		</View>
	);
}
