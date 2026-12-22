import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/shared/lib/cn';

/** One fact in a sheet: icon and label on the left, value or control on the right. */
export function DetailRow({
	icon: Icon,
	label,
	children,
	className,
}: {
	icon?: LucideIcon;
	label: ReactNode;
	children: ReactNode;
	className?: string;
}) {
	return (
		<div
			className={cn(
				'flex min-h-13 min-w-0 flex-wrap items-center gap-x-3 gap-y-1 border-b border-border py-2 last:border-b-0',
				className,
			)}
		>
			{Icon && <Icon className="size-5 shrink-0 text-muted-foreground" aria-hidden />}
			<span className="text-body">{label}</span>
			<span className="ml-auto flex min-w-0 items-center gap-2 text-right text-body font-semibold">
				{children}
			</span>
		</div>
	);
}
