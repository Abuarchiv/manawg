import type { ReactNode } from 'react';
import { cn } from '@/shared/lib/cn';

/** Focus ring of a form row whose own control is invisible or has no border. */
export const ROW_FOCUS =
	'relative has-[:is(select,input,button):focus-visible]:rounded-lg has-[:is(select,input,button):focus-visible]:ring-3 has-[:is(select,input,button):focus-visible]:ring-ring';

/** Ground under the value of a row that can be changed; a value that can only be read has none. */
export const FIELD_VALUE =
	'flex min-h-9 min-w-0 items-center gap-2 rounded-[1.125rem] bg-secondary px-[min(0.875rem,3.5vw)] [overflow-wrap:anywhere] hyphens-auto dark:bg-accent';

/** One fact in a sheet: label on the left, value or control on the right. */
export function DetailRow({
	label,
	children,
	className,
}: {
	label: ReactNode;
	children: ReactNode;
	className?: string;
}) {
	return (
		<div
			className={cn(
				'flex min-h-12 min-w-0 flex-wrap items-center gap-x-3 gap-y-1 py-1.5',
				className,
			)}
		>
			<span className="text-body">{label}</span>
			<span className="ml-auto flex min-w-0 items-center gap-2 text-right text-body font-semibold">
				{children}
			</span>
		</div>
	);
}
