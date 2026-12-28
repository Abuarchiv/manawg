import { useLocale, useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { CloseIcon, PlusIcon } from '@/components/ui/icons';
import { DayRow } from '@/components/wg/DayRow';
import { PICKER_OVERLAY, PickerText } from '@/features/events/components/PickerText';
import type { EventFormValues } from '@/features/events/event-form-values';
import { dateTimeFormat } from '@/shared/i18n/intl';
import type { Locale } from '@/shared/i18n/locale';

/** The two halves of `YYYY-MM-DDTHH:mm`; both are empty while nothing is chosen. */
export const datePart = (value: string) => value.slice(0, 10);
export const timePart = (value: string) => value.slice(11, 16);
/** The time that shows and counts while none is chosen. */
export const EVENING = '19:00';

type Times = Pick<EventFormValues, 'startsAt' | 'endsAt' | 'allDay'>;

interface TimeFieldsProps {
	idPrefix: string;
	values: Times;
	onChange: (patch: Partial<Times>) => void;
	disabled: boolean;
	/** The end lies before the start. */
	endInvalid: boolean;
	errorId: string;
	/** The message that belongs to the times, directly below them. */
	children: ReactNode;
}

/** The gray ground of what can be tapped here. */
const PICK = 'rounded-2xl bg-secondary px-2.5 py-1.5';

/** Start and end as large numbers; the end only takes room once there is one. */
export function TimeFields({
	idPrefix,
	values,
	onChange,
	disabled,
	endInvalid,
	errorId,
	children,
}: TimeFieldsProps) {
	const t = useTranslations('events.form');
	const locale = useLocale() as Locale;
	const { startsAt, endsAt, allDay } = values;
	const startDay = datePart(startsAt);
	const startTime = timePart(startsAt) || EVENING;
	const endDay = datePart(endsAt);
	const endTime = timePart(endsAt);
	const clock = (time: string) =>
		dateTimeFormat(locale, { hour: '2-digit', minute: '2-digit' }).format(
			new Date(`2000-01-01T${time}`),
		);
	if (allDay) return children;
	return (
		<div className="@container min-w-0 pt-4">
			<div className="flex min-h-14 min-w-0 flex-wrap items-center gap-x-3 text-[length:max(1.375rem,min(2.5rem,11.5cqw))] leading-none font-cut">
				<PickerText text={<span className={PICK}>{clock(startTime)}</span>}>
					<input
						id={`${idPrefix}-start-time`}
						type="time"
						value={startTime}
						aria-label={t('time')}
						// An event without all day always has a time, so clearing keeps the last one.
						onChange={(event) => {
							const time = event.target.value;
							if (time && startDay) onChange({ startsAt: `${startDay}T${time}` });
						}}
						required
						disabled={disabled}
						className={PICKER_OVERLAY}
					/>
				</PickerText>
				{endTime && (
					<span className="text-lg font-medium tracking-normal text-muted-foreground">
						{t('to')}
					</span>
				)}
				<PickerText
					text={
						endTime ? (
							<span className={PICK}>{clock(endTime)}</span>
						) : (
							<span className="flex items-center gap-1 rounded-full bg-secondary py-2.5 pr-4 pl-3 text-sm font-semibold tracking-normal text-foreground">
								<PlusIcon className="size-4.5" />
								{t('end')}
							</span>
						)
					}
					invalid={endInvalid}
				>
					<input
						id={`${idPrefix}-end-time`}
						type="time"
						value={endTime}
						aria-label={t('end')}
						aria-invalid={endInvalid || undefined}
						aria-describedby={endInvalid ? errorId : undefined}
						onChange={(event) => {
							const time = event.target.value;
							const day = endDay || startDay;
							onChange({ endsAt: time && day ? `${day}T${time}` : '' });
						}}
						disabled={disabled}
						className={PICKER_OVERLAY}
					/>
				</PickerText>
				{endTime && (
					<Button
						type="button"
						variant="ghost"
						size="icon"
						className="-mr-2 ml-auto text-muted-foreground"
						aria-label={t('removeEnd')}
						disabled={disabled}
						onClick={() => onChange({ endsAt: '' })}
					>
						<CloseIcon aria-hidden />
					</Button>
				)}
			</div>
			{children}
		</div>
	);
}

/** The last day, for what runs overnight or for several days. */
export function EndDayRow({
	idPrefix,
	values,
	onChange,
	disabled,
	endInvalid,
	errorId,
}: Omit<TimeFieldsProps, 'children'>) {
	const t = useTranslations('events.form');
	const { startsAt, endsAt, allDay } = values;
	const startDay = datePart(startsAt);
	const endDay = datePart(endsAt);
	const endTime = timePart(endsAt);
	const severalDays = endDay !== '' && endDay !== startDay;
	return (
		<DayRow
			id={`${idPrefix}-end`}
			label={t('endDate')}
			value={endDay}
			empty={t('sameDay')}
			shown={severalDays ? null : t('sameDay')}
			quiet={!severalDays}
			min={startDay || undefined}
			errorId={allDay && endInvalid ? errorId : undefined}
			onChange={(day) => {
				if (day) onChange({ endsAt: `${day}T${endTime || timePart(startsAt) || '00:00'}` });
				// Without a day of its own the end is a time on the start day again.
				else onChange({ endsAt: !allDay && startDay && endTime ? `${startDay}T${endTime}` : '' });
			}}
			disabled={disabled}
		/>
	);
}
