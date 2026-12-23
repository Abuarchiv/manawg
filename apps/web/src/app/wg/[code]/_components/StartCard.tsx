import type { ReactNode } from 'react';
import { CheckIcon, type Icon } from '@/components/ui/icons';
import { ThingPhoto } from '@/components/ui/thing';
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
				'@container relative flex min-h-42 min-w-0 flex-col overflow-hidden rounded-3xl p-[min(1.25rem,6cqw)] transition-colors duration-300',
				done
					? 'bg-yellow text-on-yellow [--primary-foreground:#fff] [--primary:#17181a]'
					: 'bg-secondary',
			)}
		>
			{/* Doubled text needs the whole width for its words. */}
			<span
				aria-hidden
				className="absolute inset-y-0 right-0 flex w-[40%] items-center justify-center @max-[14rem]:hidden"
			>
				<ThingPhoto thing={thing} box={148} className="stage-photo" />
				{done && (
					<span className="motion-safe:animate-story-check absolute right-4 bottom-3 flex size-10 items-center justify-center rounded-full bg-[#17181a] text-white">
						<Mark className="size-5.5" strokeWidth={3} aria-hidden />
					</span>
				)}
				{overlay}
			</span>
			<div className="relative flex w-[60%] min-w-0 flex-1 flex-col items-start justify-between gap-4 @max-[14rem]:w-full">
				{children}
			</div>
		</div>
	);
}
