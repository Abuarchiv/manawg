import type { ReactNode } from 'react';
import { cn } from '@/shared/lib/cn';

/** Lies over a `PickerText`: the native control stays in charge, its own look does not show. */
export const PICKER_OVERLAY =
	'absolute inset-0 size-full min-w-0 cursor-pointer opacity-0! [&::-webkit-calendar-picker-indicator]:absolute [&::-webkit-calendar-picker-indicator]:inset-0 [&::-webkit-calendar-picker-indicator]:size-full';

/** A value in words; a tap on it reaches the native control in `children`. */
export function PickerText({
	text,
	quiet = false,
	invalid = false,
	className,
	children,
}: {
	text: ReactNode;
	quiet?: boolean;
	invalid?: boolean;
	className?: string;
	children: ReactNode;
}) {
	return (
		<span
			className={cn(
				'relative -mx-1.5 flex min-h-11 min-w-11 items-center justify-end gap-1 rounded-lg px-1.5 has-focus-visible:ring-2 has-focus-visible:ring-ring motion-safe:transition-transform motion-safe:duration-150 motion-safe:active:scale-[0.97]',
				quiet && 'font-normal text-muted-foreground',
				invalid && 'text-destructive-text ring-2 ring-destructive',
				className,
			)}
		>
			<span aria-hidden className="flex min-w-0 items-center gap-1">
				{text}
			</span>
			{children}
		</span>
	);
}
