import type { ReactNode } from 'react';
import {
	Collapsible,
	CollapsiblePanel,
	CollapsibleTrigger,
} from '@/components/animate-ui/primitives/base/collapsible';
import { ChevronDownIcon } from '@/components/ui/icons';

/** A heading in the form that opens rarely needed detail in place. */
export function FormDisclosure({
	label,
	value,
	open,
	onOpenChange,
	disabled,
	children,
}: {
	label: string;
	value: string;
	open: boolean;
	onOpenChange: (open: boolean) => void;
	disabled: boolean;
	children: ReactNode;
}) {
	return (
		<Collapsible open={open} onOpenChange={onOpenChange}>
			<CollapsibleTrigger
				type="button"
				disabled={disabled}
				className="group/row -mx-3 flex min-h-13 w-[calc(100%+1.5rem)] flex-wrap items-center gap-x-3 gap-y-1 rounded-2xl px-3 py-2 text-left text-body outline-none focus-visible:ring-3 focus-visible:ring-ring motion-safe:transition-transform motion-safe:active:scale-[0.98]"
			>
				<span className="text-lg font-bold">{label}</span>
				<span className="ml-auto flex min-w-0 items-center gap-2 text-right text-sm font-medium">
					<span>{value}</span>
					<ChevronDownIcon
						aria-hidden
						className="size-4.5 shrink-0 text-muted-foreground transition-transform group-aria-expanded/row:rotate-180"
					/>
				</span>
			</CollapsibleTrigger>
			<CollapsiblePanel transition={{ duration: 0.25, ease: 'easeOut' }}>
				<div className="pt-2 pb-5">{children}</div>
			</CollapsiblePanel>
		</Collapsible>
	);
}
