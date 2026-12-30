import { type ReactNode, useId, useRef } from 'react';
import { ChevronDownIcon } from '@/components/ui/icons';
import { bringIntoView } from '@/shared/lib/bring-into-view';

/** A heading in the form that opens rarely needed detail in place, like `Fold` on a page. */
export function FormDisclosure({
	label,
	value,
	open,
	onOpenChange,
	disabled,
	keepMounted = false,
	children,
}: {
	label: string;
	value: string;
	open: boolean;
	onOpenChange: (open: boolean) => void;
	disabled: boolean;
	/** For content with a state of its own, which closing must not throw away. */
	keepMounted?: boolean;
	children: ReactNode;
}) {
	const bodyId = useId();
	const rootRef = useRef<HTMLDivElement>(null);
	return (
		<div ref={rootRef}>
			<button
				type="button"
				tabIndex={0}
				disabled={disabled}
				aria-expanded={open}
				aria-controls={open || keepMounted ? bodyId : undefined}
				onClick={() => {
					onOpenChange(!open);
					if (!open) requestAnimationFrame(() => bringIntoView(rootRef.current));
				}}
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
			</button>
			{(open || keepMounted) && (
				<div
					id={bodyId}
					hidden={!open}
					className="pt-2 pb-5 motion-safe:animate-in motion-safe:duration-200 motion-safe:fade-in-0 motion-safe:slide-in-from-top-2"
				>
					{children}
				</div>
			)}
		</div>
	);
}
