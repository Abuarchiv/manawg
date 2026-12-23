'use client';

import { ChevronDown } from 'lucide-react';
import { useLocale } from 'next-intl';
import { formatDay } from '@/features/chores/components/chore-dates';
import type { Locale } from '@/shared/i18n/locale';

/**
 * Value of a date row. The native field lies invisibly on top, so the whole value opens the
 * platform's date picker and an empty field can say what happens without a date.
 */
export function DayInput({
	id,
	value,
	empty,
	min,
	disabled,
	onChange,
}: {
	id: string;
	value: string;
	/** Shown while no day is picked. */
	empty: string;
	min?: string | undefined;
	disabled: boolean;
	onChange: (day: string) => void;
}) {
	const locale = useLocale() as Locale;
	return (
		<span className="relative flex min-h-11 items-center gap-1.5 rounded-md has-focus-visible:ring-3 has-focus-visible:ring-ring has-disabled:opacity-50">
			{value
				? formatDay(`${value}T12:00:00Z`, locale, {
						weekday: 'short',
						day: 'numeric',
						month: 'short',
						year: 'numeric',
					})
				: empty}
			<ChevronDown className="size-5 text-muted-foreground" aria-hidden />
			<input
				id={id}
				type="date"
				value={value}
				min={min}
				disabled={disabled}
				onChange={(event) => onChange(event.target.value)}
				onClick={(event) => {
					// Desktop browsers open the picker only from their own icon, which is invisible here.
					event.currentTarget.showPicker?.();
				}}
				className="absolute inset-0 size-full min-w-0 cursor-pointer appearance-none opacity-0"
			/>
		</span>
	);
}
