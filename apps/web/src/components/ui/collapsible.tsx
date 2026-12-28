'use client';

import { Collapsible as CollapsiblePrimitive } from '@base-ui/react/collapsible';
import { cn } from '@/shared/lib/cn';

export const Collapsible = CollapsiblePrimitive.Root;
export const CollapsibleTrigger = CollapsiblePrimitive.Trigger;

type CollapsiblePanelProps = Omit<CollapsiblePrimitive.Panel.Props, 'className'> & {
	className?: string;
};

/** Folds its content open and shut. It clips its edges, so focus rings need room inside. */
export function CollapsiblePanel({ className, ...props }: CollapsiblePanelProps) {
	return (
		<CollapsiblePrimitive.Panel
			data-slot="collapsible-panel"
			className={cn(
				'h-(--collapsible-panel-height) overflow-hidden transition-[height,opacity] duration-[250ms] ease-out data-ending-style:h-0 data-ending-style:opacity-0 data-starting-style:h-0 data-starting-style:opacity-0',
				className,
			)}
			{...props}
		/>
	);
}
