import { useTranslations } from 'next-intl';
import { type ReactNode, type Ref, useState } from 'react';
import { Switch } from '@/components/animate-ui/components/base/switch';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { DrawerFooter } from '@/components/ui/drawer';
import { DetailRow } from '@/components/wg/DetailRow';
import { FormDisclosure } from '@/components/wg/FormDisclosure';
import { SubmitButton } from '@/components/wg/SubmitButton';
import { useWg } from '@/components/wg/WgContextProvider';
import { DayStrip } from '@/features/events/components/DayStrip';
import {
	EventStage,
	SHEET_BODY,
	SHEET_FOOTER,
	SHEET_SCROLL,
	titleSize,
} from '@/features/events/components/EventStage';
import {
	datePart,
	EndDayRow,
	EVENING,
	TimeFields,
	timePart,
} from '@/features/events/components/TimeFields';
import type { EventFormError } from '@/features/events/components/use-event-form';
import type { EventFormValues } from '@/features/events/event-form-values';
import {
	EVENT_DESCRIPTION_MAX,
	EVENT_LOCATION_MAX,
	EVENT_TITLE_MAX,
} from '@/features/events/event-limits';
import { toDatetimeLocalValue } from '@/features/events/events';
import { cn } from '@/shared/lib/cn';

/** Free text; the placeholder names it and it grows with what is written. */
function TextRow({
	label,
	oneLine = false,
	onChange,
	...field
}: {
	label: string;
	/** May wrap, but a pasted line break becomes a space. */
	oneLine?: boolean;
	onChange: (value: string) => void;
	id: string;
	value: string;
	placeholder: string;
	maxLength: number;
	disabled: boolean;
}) {
	return (
		<label className="mt-2 flex min-h-13 min-w-0 cursor-text rounded-lg bg-secondary px-4 py-3.5 has-focus-visible:ring-3 has-focus-visible:ring-ring">
			<textarea
				{...field}
				rows={1}
				aria-label={label}
				onChange={(event) =>
					onChange(oneLine ? event.target.value.replace(/\s*\n\s*/g, ' ') : event.target.value)
				}
				className="field-sizing-content w-full min-w-0 resize-none bg-transparent text-body outline-none placeholder:text-muted-foreground @max-[14rem]:hyphens-auto"
			/>
		</label>
	);
}

function FieldError({
	id,
	className,
	children,
}: {
	id: string;
	className?: string;
	children: string;
}) {
	return (
		<p
			id={id}
			role="alert"
			className={cn('text-meta font-medium text-destructive-text', className)}
		>
			{children}
		</p>
	);
}

/** The form of a new or an existing event: what, when, and quietly the rest. */
export function EventForm({
	idPrefix,
	values,
	onChange,
	startOn = (day) => `${day}T${timePart(values.startsAt) || EVENING}`,
	error,
	serverError,
	busy,
	submitLabel,
	busyLabel,
	onSubmit,
	templates,
	scope,
	fromTitle,
	startsSeries = false,
	recurrence,
	stageRef,
	person,
}: {
	idPrefix: string;
	values: EventFormValues;
	onChange: (patch: Partial<EventFormValues>) => void;
	/** The start on another day; a new event suggests another time there. */
	startOn?: (day: string) => string;
	error: EventFormError | null;
	serverError: string | null;
	busy: boolean;
	submitLabel: string;
	busyLabel: string;
	onSubmit: () => void;
	/** Stands under the empty title of a new event. */
	templates?: ReactNode;
	/** One date or the whole series. */
	scope?: ReactNode;
	/** Says that day or time come from the title, above the day they changed. */
	fromTitle?: ReactNode;
	/** The day is the first one of a series, not the one that was tapped. */
	startsSeries?: boolean;
	recurrence?: ReactNode;
	stageRef?: Ref<HTMLDivElement>;
	/** Who entered an existing event; a new one is the reader's. */
	person?: string | undefined;
}) {
	const t = useTranslations('events.form');
	const { identity } = useWg();
	const errorId = `${idPrefix}-error`;
	// A place or a note that is there already may be what somebody came to change.
	const [moreOpen, setMoreOpen] = useState(Boolean(values.location || values.description));
	const { title, startsAt, endsAt, allDay } = values;
	const startDay = datePart(startsAt);
	const endInvalid = error?.field === 'endsAt';
	const empty = !title.trim();
	const times = {
		idPrefix,
		values,
		onChange,
		disabled: busy,
		endInvalid,
		errorId,
	};

	function changeDay(day: string): void {
		const next = day && startOn(day);
		// The end keeps its distance to the start.
		const end = Date.parse(endsAt) + Date.parse(next) - Date.parse(startsAt);
		onChange({
			startsAt: next,
			...(end ? { endsAt: toDatetimeLocalValue(new Date(end)) } : {}),
		});
	}

	return (
		<form
			noValidate
			onSubmit={(event) => {
				event.preventDefault();
				onSubmit();
			}}
			className="flex min-h-0 flex-col"
		>
			<div className={SHEET_SCROLL}>
				<EventStage
					ref={stageRef}
					title={title}
					person={person ?? identity.name}
					date={startDay ? new Date(`${startDay}T00:00`) : new Date()}
				>
					<textarea
						id={`${idPrefix}-title`}
						rows={1}
						value={title}
						// One line of text that may wrap: a pasted line break becomes a space.
						onChange={(event) => onChange({ title: event.target.value.replace(/\s*\n\s*/g, ' ') })}
						onKeyDown={(event) => {
							if (event.key !== 'Enter' || event.nativeEvent.isComposing) return;
							event.preventDefault();
							event.currentTarget.blur();
						}}
						maxLength={EVENT_TITLE_MAX}
						aria-label={t('title')}
						placeholder={t('titlePlaceholder')}
						required
						disabled={busy}
						enterKeyHint="done"
						aria-invalid={error?.field === 'title' || undefined}
						aria-describedby={error?.field === 'title' ? errorId : undefined}
						style={titleSize(empty ? t('titlePlaceholder') : title, empty ? 0.86 : 0.54)}
						// The padding keeps the first letter and the tails of a "g" inside the field.
						className={cn(
							'field-sizing-content -mx-1 min-h-11 max-w-[calc(100%+0.5rem)] resize-none bg-transparent px-1 pb-[0.2em] leading-[1.15] font-cut outline-none [overflow-wrap:anywhere] placeholder:text-foreground/65',
							empty ? 'w-full' : 'w-[58%] @max-[14rem]:w-full',
						)}
					/>
					{error?.field === 'title' && (
						<FieldError
							id={errorId}
							className="mt-1 mr-auto rounded-full bg-popover px-3 py-1 motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-top-1"
						>
							{error.text}
						</FieldError>
					)}
					{empty && templates}
				</EventStage>
				<div className={SHEET_BODY}>
					{scope}
					{fromTitle}
					<DayStrip
						id={`${idPrefix}-start`}
						label={startsSeries ? t('seriesFrom') : t('date')}
						visibleLabel={startsSeries}
						value={startDay}
						onChange={changeDay}
						disabled={busy}
						invalid={error?.field === 'startsAt'}
						describedBy={error?.field === 'startsAt' ? errorId : undefined}
					>
						{error?.field === 'startsAt' && (
							<FieldError id={errorId} className="pt-2">
								{error.text}
							</FieldError>
						)}
					</DayStrip>
					<TimeFields {...times}>
						{!allDay && endInvalid && (
							<FieldError id={errorId} className="pt-1.5 pb-1">
								{error.text}
							</FieldError>
						)}
					</TimeFields>
					<div className="mt-2 flex min-w-0 flex-col">
						<DetailRow label={<label htmlFor={`${idPrefix}-all-day`}>{t('allDay')}</label>}>
							<Switch
								id={`${idPrefix}-all-day`}
								checked={allDay}
								onCheckedChange={(checked) => onChange({ allDay: checked === true })}
								disabled={busy}
							/>
						</DetailRow>
						{(allDay || timePart(endsAt)) && <EndDayRow {...times} />}
						{allDay && endInvalid && (
							<FieldError id={errorId} className="py-2">
								{error.text}
							</FieldError>
						)}
						{recurrence}
						<FormDisclosure
							label={t('more')}
							value={moreOpen ? '' : t('moreHint')}
							open={moreOpen}
							onOpenChange={setMoreOpen}
							disabled={busy}
						>
							<TextRow
								id={`${idPrefix}-location`}
								label={t('location')}
								placeholder={t('locationPlaceholder')}
								value={values.location}
								onChange={(location) => onChange({ location })}
								maxLength={EVENT_LOCATION_MAX}
								disabled={busy}
								oneLine
							/>
							<TextRow
								id={`${idPrefix}-description`}
								label={t('note')}
								placeholder={t('note')}
								value={values.description}
								onChange={(description) => onChange({ description })}
								maxLength={EVENT_DESCRIPTION_MAX}
								disabled={busy}
							/>
						</FormDisclosure>
					</div>
				</div>
			</div>
			<DrawerFooter className={SHEET_FOOTER}>
				{serverError && (
					<Alert variant="destructive" className="mb-2 max-h-[35dvh] overflow-y-auto">
						<AlertDescription>{serverError}</AlertDescription>
					</Alert>
				)}
				<SubmitButton missing={empty ? 'title' : null} pending={busy} pendingLabel={busyLabel}>
					{submitLabel}
				</SubmitButton>
			</DrawerFooter>
		</form>
	);
}
