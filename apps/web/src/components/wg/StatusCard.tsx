import type { ComponentProps, ReactNode } from 'react';
import { CheckIcon } from '@/components/ui/icons';
import { ThingPhoto } from '@/components/ui/thing';
import { cn } from '@/shared/lib/cn';
import type { Thing } from '@/shared/things';

/**
 * A state of the app (offline, unsent changes, signed out) as a card that hangs below the clock,
 * like a system notification. It takes its room in the page instead of covering it; the band
 * behind it has the colour of the page's top, so a yellow stage still runs up to the edge.
 */
export function StatusCard({
	as = 'div',
	thing,
	title,
	detail,
	action,
	leaving = false,
	className,
	...props
}: Omit<ComponentProps<'div'>, 'title' | 'ref'> & {
	ref: (el: HTMLElement | null) => void;
	as?: 'div' | 'output';
	/** What the state is about; without one the card says that something is fine again. */
	thing?: Thing;
	title: ReactNode;
	detail?: ReactNode;
	action?: ReactNode;
	/** Folds away; the owner removes it afterwards. */
	leaving?: boolean;
}) {
	const Element = as as 'div';
	return (
		<Element
			className={cn(
				'sticky top-[env(safe-area-inset-top,0px)] z-20 grid bg-background transition-[grid-template-rows,background-color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-has-[.stage-edge:not([hidden])]/wg-shell:bg-(--stage-top) motion-reduce:transition-none starting:grid-rows-[0fr]',
				// Covers the clock's area as well once the page scrolls.
				'before:absolute before:inset-x-0 before:bottom-full before:h-[env(safe-area-inset-top,0px)] before:bg-inherit',
				leaving ? 'grid-rows-[0fr]' : 'grid-rows-[1fr]',
				className,
				'data-flow:relative data-flow:top-0',
			)}
			{...props}
		>
			<div className="@container min-h-0 overflow-hidden">
				<div className="mx-[clamp(0.5rem,3vw,0.75rem)] mt-2 mb-1.5 flex flex-wrap items-center justify-end gap-x-2 gap-y-1.5 rounded-[1.75rem] bg-secondary p-1.5 pr-2 text-foreground group-has-[.stage-edge:not([hidden])]/wg-shell:bg-card">
					{/* With enlarged text the button moves below; photo and words stay together. */}
					<div className="flex min-w-0 flex-[1_1_10rem] items-center gap-2">
						<span
							aria-hidden
							className={cn(
								// On the narrowest phones the words need the room of the picture.
								'flex size-[44px] shrink-0 items-center justify-center rounded-full transition-colors duration-300 @max-[21rem]:hidden',
								thing ? 'bg-sky' : 'bg-yellow text-on-yellow',
							)}
						>
							{thing ? (
								<ThingPhoto thing={thing} box={38} />
							) : (
								<CheckIcon
									className="motion-safe:animate-story-check size-6"
									strokeWidth={3}
									aria-hidden
								/>
							)}
						</span>
						<span className="flex min-w-0 flex-1 flex-col leading-tight @max-[21rem]:pl-3">
							<span className="text-sm font-semibold text-pretty">{title}</span>
							{detail && (
								<span className="text-meta text-pretty text-muted-foreground">{detail}</span>
							)}
						</span>
					</div>
					{action}
				</div>
			</div>
		</Element>
	);
}
