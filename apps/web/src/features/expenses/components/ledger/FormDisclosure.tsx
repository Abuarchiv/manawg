import { ChevronDown, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import {
	Collapsible,
	CollapsiblePanel,
	CollapsibleTrigger,
} from '@/components/animate-ui/primitives/base/collapsible';
import { cn } from '@/shared/lib/cn';

/** A form row that opens in place: rarely needed detail stays one tap away. */
export function FormDisclosure({
	icon: Icon,
	label,
	value,
	plain = false,
	open,
	onOpenChange,
	disabled,
	children,
}: {
	/** Without one the row is the heading of what stands below it. */
	icon?: LucideIcon;
	label: string;
	value?: ReactNode;
	/** The value itself says that a tap opens more. */
	plain?: boolean;
	open: boolean;
	onOpenChange: (open: boolean) => void;
	disabled: boolean;
	children: ReactNode;
}) {
	return (
		<Collapsible
			open={open}
			onOpenChange={onOpenChange}
			className={cn(Icon && 'border-b border-border last:border-b-0')}
		>
			<CollapsibleTrigger
				type="button"
				disabled={disabled}
				className="group/row -mx-3 flex min-h-13 w-[calc(100%+1.5rem)] flex-wrap items-center gap-x-3 gap-y-1 rounded-2xl px-3 py-2 text-left text-body outline-none focus-visible:ring-3 focus-visible:ring-ring motion-safe:transition-transform motion-safe:active:scale-[0.98]"
			>
				{Icon && <Icon className="size-5 shrink-0 text-muted-foreground" aria-hidden />}
				<span className={cn(!Icon && 'text-lg font-bold')}>{label}</span>
				<span
					className={cn(
						'ml-auto flex min-w-0 items-center gap-2 text-right',
						Icon ? 'font-semibold' : 'text-sm font-medium',
					)}
				>
					{value}
					{!plain && (
						<ChevronDown
							aria-hidden
							className="size-4.5 shrink-0 text-muted-foreground transition-transform group-aria-expanded/row:rotate-180"
						/>
					)}
				</span>
			</CollapsibleTrigger>
			<CollapsiblePanel transition={{ duration: 0.25, ease: 'easeOut' }}>
				<div className="pt-2 pb-5">{children}</div>
			</CollapsiblePanel>
		</Collapsible>
	);
}
