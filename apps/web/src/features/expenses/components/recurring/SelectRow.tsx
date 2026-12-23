import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { DetailRow } from '@/components/wg/DetailRow';

/** Focus ring of a form row whose own control is invisible or has no border. */
export const ROW_FOCUS =
	'relative has-[:is(select,input,button):focus-visible]:rounded-lg has-[:is(select,input,button):focus-visible]:ring-3 has-[:is(select,input,button):focus-visible]:ring-ring';

interface SelectRowProps {
	id: string;
	icon: LucideIcon;
	label: string;
	/** What the row shows for the chosen option. */
	display: ReactNode;
	value: string | number;
	onChange: (value: string) => void;
	disabled: boolean;
	/** The options. */
	children: ReactNode;
}

/** A form row that is a native select as a whole: the select lies invisibly over it. */
export function SelectRow({
	id,
	icon,
	label,
	display,
	value,
	onChange,
	disabled,
	children,
}: SelectRowProps) {
	return (
		<DetailRow icon={icon} label={<label htmlFor={id}>{label}</label>} className={ROW_FOCUS}>
			<span aria-hidden className="flex min-w-0 items-center gap-2 break-words">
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
