import type { ReactNode } from 'react';
import { useDayText } from '@/core/hooks/use-day-text';
import { cn } from '@/shared/lib/cn';
import { DetailRow, FieldValue, ROW_FOCUS } from './DetailRow';

/**
 * A form row that is the platform's date picker as a whole: the native field lies invisibly over
 * it, so the row can show the day in words and say what an empty field means.
 */
export function DayRow({
	id,
	label,
	value,
	empty,
	shown,
	quiet,
	onChange,
	min,
	max,
	disabled,
	readOnly,
	required,
	errorId,
	today,
}: {
	id: string;
	label: ReactNode;
	/** `YYYY-MM-DD`, empty while no day is picked. */
	value: string;
	/** Shown while no day is picked. */
	empty: string;
	/** Text instead of the picked day. */
	shown?: string | null | undefined;
	quiet?: boolean;
	onChange: (day: string) => void;
	min?: string | undefined;
	max?: string | undefined;
	disabled?: boolean;
	readOnly?: boolean;
	required?: boolean;
	/** Id of the message that says what is wrong with the day; nothing is wrong without it. */
	errorId?: string | undefined;
	/** Today as `YYYY-MM-DD` where the day follows the flat instead of this device. */
	today?: string;
}) {
	const dayText = useDayText(today);
	const day = value ? new Date(`${value}T00:00`) : null;
	return (
		<DetailRow
			label={<label htmlFor={id}>{label}</label>}
			className={cn(ROW_FOCUS, disabled && 'opacity-50')}
		>
			<FieldValue
				className={cn(quiet && 'text-muted-foreground', errorId && 'text-destructive-text')}
			>
				{shown ?? (day && !Number.isNaN(day.getTime()) ? dayText(day, 'short') : empty)}
			</FieldValue>
			<input
				id={id}
				type="date"
				value={value}
				min={min}
				max={max}
				onChange={(event) => onChange(event.target.value)}
				// Desktop browsers open the calendar only from the small icon, which is invisible here.
				onClick={(event) => {
					try {
						event.currentTarget.showPicker();
					} catch {
						// Not supported or not allowed: the field can still be typed in.
					}
				}}
				disabled={disabled}
				readOnly={readOnly}
				required={required}
				aria-invalid={errorId ? true : undefined}
				aria-describedby={errorId}
				className="absolute inset-0 size-full cursor-pointer appearance-none opacity-0"
			/>
		</DetailRow>
	);
}
