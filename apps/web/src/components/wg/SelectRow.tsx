import type { ReactNode } from 'react';
import { cn } from '@/shared/lib/cn';
import { DetailRow, FIELD_VALUE, ROW_FOCUS } from './DetailRow';

/** A form row that is a native select as a whole: the select lies invisibly over it. */
export function SelectRow({
	id,
	label,
	display,
	value,
	onChange,
	disabled,
	children,
}: {
	id: string;
	label: string;
	/** What the row shows for the chosen option. */
	display: ReactNode;
	value: string | number;
	onChange: (value: string) => void;
	disabled: boolean;
	/** The options. */
	children: ReactNode;
}) {
	return (
		<DetailRow
			label={<label htmlFor={id}>{label}</label>}
			className={cn(ROW_FOCUS, disabled && 'opacity-50')}
		>
			<span aria-hidden className={FIELD_VALUE}>
				{display}
			</span>
			<select
				id={id}
				data-slot="native-select"
				value={value}
				onChange={(event) => onChange(event.target.value)}
				disabled={disabled}
				className="absolute inset-0 size-full cursor-pointer appearance-none opacity-0"
			>
				{children}
			</select>
		</DetailRow>
	);
}
