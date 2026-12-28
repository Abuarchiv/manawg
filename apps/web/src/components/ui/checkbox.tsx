'use client';

import { Checkbox as CheckboxPrimitive } from '@base-ui/react/checkbox';
import { cn } from '@/shared/lib/cn';

type CheckboxProps = Omit<
	CheckboxPrimitive.Root.Props,
	'children' | 'className' | 'render' | 'nativeButton'
> & { className?: string };

/** Round box whose tick draws itself in. */
export function Checkbox({ className, ...props }: CheckboxProps) {
	return (
		<CheckboxPrimitive.Root
			{...props}
			// A real <button type="button">: it never submits a form around it.
			nativeButton
			render={<button type="button" />}
			data-slot="checkbox"
			className={cn(
				'group/checkbox flex size-6 shrink-0 items-center justify-center rounded-full border-[1.5px] border-input bg-background outline-none transition-colors duration-150 focus-visible:ring-3 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 data-checked:border-primary data-checked:bg-primary data-checked:text-primary-foreground motion-safe:active:scale-95',
				className,
			)}
		>
			<svg
				data-slot="checkbox-indicator"
				aria-hidden="true"
				viewBox="0 0 24 24"
				fill="none"
				stroke="currentColor"
				strokeWidth="3.5"
				strokeLinecap="round"
				strokeLinejoin="round"
				className="size-4"
			>
				{/* Hidden as well as undrawn: a round cap would leave a dot. */}
				<path
					d="m5 12.5 5 5L19 7"
					pathLength={1}
					strokeDasharray={1}
					className="opacity-0 transition-[stroke-dashoffset,opacity] duration-200 [stroke-dashoffset:1] group-data-checked/checkbox:opacity-100 group-data-checked/checkbox:[stroke-dashoffset:0]"
				/>
			</svg>
		</CheckboxPrimitive.Root>
	);
}
