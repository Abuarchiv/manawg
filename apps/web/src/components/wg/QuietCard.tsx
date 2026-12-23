import type { CSSProperties, ReactNode } from 'react';
import { ThingPhoto } from '@/components/ui/thing';
import { cn } from '@/shared/lib/cn';
import type { Thing } from '@/shared/things';

/**
 * The yellow card of a page with nothing to do on it: nothing entered yet, everything settled, a
 * free day. Large words, one thing that runs off the corner and at most one button.
 */
export function QuietCard({
	thing,
	title,
	as: Title = 'h2',
	id,
	children,
	action,
}: {
	thing: Thing;
	title: string;
	as?: 'h2' | 'p';
	/** Makes the title a target for the focus. */
	id?: string;
	children?: ReactNode;
	action?: ReactNode;
}) {
	return (
		<div className="@container">
			<div
				className="studio relative isolate flex min-h-52 min-w-0 flex-col overflow-hidden rounded-[2rem] p-[min(1.25rem,6cqw)] [--ring:#17181a]"
				style={{ '--ground': 'var(--yellow)' } as CSSProperties}
			>
				<span
					aria-hidden
					className="absolute -right-8 -bottom-6 -z-10 origin-bottom-right @max-[19rem]:scale-70 @max-[14rem]:hidden"
				>
					<ThingPhoto thing={thing} box={188} className="stage-photo" />
				</span>
				<Title
					{...(id && { id, tabIndex: -1 })}
					className={cn(
						'w-[68%] text-[min(2.5rem,11cqw)] @max-[14rem]:w-full @max-[14rem]:text-2xl',
						'pb-[0.08em] leading-[0.96] font-cut text-balance break-words hyphens-auto outline-none',
					)}
				>
					{title}
				</Title>
				{children && (
					<div className="mt-2 w-[56%] text-body leading-snug font-medium text-pretty break-words hyphens-auto @max-[14rem]:w-full">
						{children}
					</div>
				)}
				{action && <div className="mt-auto flex pt-4">{action}</div>}
			</div>
		</div>
	);
}
