import type { ReactNode } from 'react';
import { CheckIcon, type Icon } from '@/components/ui/icons';
import { LEAD_CARD, LEAD_WORDS, LeadPhoto, PersonPanel } from '@/components/wg/lead-card';
import { useWg } from '@/components/wg/WgContextProvider';
import { cn } from '@/shared/lib/cn';
import type { Thing } from '@/shared/things';

/**
 * The top of the start page, yellow once something is done: words and the button on the left,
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
	const { identity } = useWg();
	const Mark = Badge ?? CheckIcon;
	return (
		<PersonPanel name={identity.name} done={done}>
			<div className={LEAD_CARD}>
				<LeadPhoto thing={thing} className="stage-photo">
					{done && (
						<span className="motion-safe:animate-story-check absolute right-3 bottom-3 flex size-8 items-center justify-center rounded-full bg-[#17181a] text-white">
							<Mark className="size-4.5" strokeWidth={3} aria-hidden />
						</span>
					)}
					{overlay}
				</LeadPhoto>
				<div
					className={cn(
						LEAD_WORDS,
						'flex min-w-0 flex-1 flex-col items-start justify-center gap-4',
					)}
				>
					{children}
				</div>
			</div>
		</PersonPanel>
	);
}
