import { CalendarDays, Clock } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useId } from 'react';
import { DayRow } from '@/components/wg/DayRow';
import { DetailRow, FIELD_VALUE, ROW_FOCUS } from '@/components/wg/DetailRow';
import { todayInputValue } from '@/core/utils/local-date';
import type { Appointment } from '@/features/announcements/appointment';
import { cn } from '@/shared/lib/cn';

/** Day and time of an appointment; without a time it lasts the whole day. */
export function AppointmentFields({
	value,
	onChange,
	disabled,
}: {
	value: Appointment;
	onChange: (value: Appointment) => void;
	disabled: boolean;
}) {
	const t = useTranslations('pinboard.appointment');
	const id = useId();
	return (
		<div className="flex flex-col">
			<DayRow
				id={`${id}-day`}
				icon={CalendarDays}
				label={t('dayLabel')}
				value={value.day}
				empty=""
				min={todayInputValue()}
				disabled={disabled}
				required
				// An appointment always has a day, so clearing keeps the last one.
				onChange={(day) => day && onChange({ ...value, day })}
			/>
			<DetailRow
				icon={Clock}
				label={<label htmlFor={`${id}-time`}>{t('timeLabel')}</label>}
				className={cn(ROW_FOCUS, disabled && 'opacity-50')}
			>
				<span aria-hidden className={cn(FIELD_VALUE, !value.time && 'text-muted-foreground')}>
					{value.time ? t('time', { time: value.time }) : t('allDay')}
				</span>
				<input
					id={`${id}-time`}
					type="time"
					value={value.time}
					disabled={disabled}
					onChange={(event) => onChange({ ...value, time: event.target.value })}
					// Desktop browsers open the picker only from the small icon, which is invisible here.
					onClick={(event) => {
						try {
							event.currentTarget.showPicker();
						} catch {
							// Not supported or not allowed: the field can still be typed in.
						}
					}}
					className="absolute inset-0 size-full cursor-pointer appearance-none opacity-0"
				/>
			</DetailRow>
		</div>
	);
}
