import type { ReactNode } from 'react';
import { ChevronDownIcon } from '@/components/ui/icons';
import { cn } from '@/shared/lib/cn';

/** Focus ring of a form row whose own control is invisible or has no border. */
export const ROW_FOCUS =
	'relative -mx-2 px-2 has-[:is(select,input,button):focus-visible]:rounded-lg has-[:is(select,input,button):focus-visible]:ring-3 has-[:is(select,input,button):focus-visible]:ring-ring';

/** Value of a row that can be changed: the arrow says so, a value that can only be read has none. */
export function FieldValue({ className, children }: { className?: string; children: ReactNode }) {
	return (
		<span
			aria-hidden
			className={cn(
				'flex min-h-9 min-w-0 items-center gap-2 [overflow-wrap:anywhere] hyphens-auto',
				className,
			)}
		>
			{children}
			<ChevronDownIcon className="size-4 shrink-0 text-muted-foreground" strokeWidth={2.5} />
		</span>
	);
}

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
