import type { ReactNode } from 'react';
import { CheckIcon, type Icon } from '@/components/ui/icons';
import { LEAD_CARD, LEAD_WORDS, LeadPhoto } from '@/components/wg/lead-card';
import { cn } from '@/shared/lib/cn';
import type { Thing } from '@/shared/things';

/**
 * The one card of the start page, yellow once something is done: words and the button on the left,
 * the thing large on the right.
 */
export function StartCard({
	thing,
	badge: Badge,
	done = false,
	overlay,
	children,
}: {
	thing: Thing;
	/** The mark on the thing once it is done; a check unless it still waits to be sent. */
	badge?: Icon;
	done?: boolean;
	/** Flies over the thing for a moment. */
	overlay?: ReactNode;
	children: ReactNode;
}) {
	const Mark = Badge ?? CheckIcon;
	return (
		<div
			className={cn(
				LEAD_CARD,
				'transition-colors duration-300',
				done
					? 'bg-yellow text-on-yellow [--primary-foreground:#fff] [--primary:#17181a]'
					: 'bg-secondary',
			)}
		>
			<LeadPhoto thing={thing} className="stage-photo">
				{done && (
					<span className="motion-safe:animate-story-check absolute right-5 bottom-5 flex size-8 items-center justify-center rounded-full bg-[#17181a] text-white">
						<Mark className="size-4.5" strokeWidth={3} aria-hidden />
					</span>
				)}
				{overlay}
			</LeadPhoto>
			<div
				className={cn(LEAD_WORDS, 'flex min-w-0 flex-1 flex-col items-start justify-between gap-4')}
			>
				{children}
			</div>
		</div>
	);
}
