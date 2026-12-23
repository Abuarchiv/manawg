import type { ReactNode } from 'react';
import { cn } from '@/shared/lib/cn';
import { StageEdge } from './StageEdge';

/**
 * Coloured top of a page: the one thing that matters now, or what its content adds up to. It runs up behind the header and the
 * status bar, and the white StageSheet below slides over it. At most one per page.
 */
export function Stage({
	children,
	className,
	ground,
}: {
	children: ReactNode;
	className?: string;
	/** Colour of the area, yellow without one; the whole shell takes it over (`data-ground`). */
	ground?: 'green' | 'orange';
}) {
	return (
		<>
			<StageEdge />
			<div data-stage data-ground={ground} className="stage">
				<div className={cn('stage-content relative flex min-w-0 flex-col px-5', className)}>
					{children}
				</div>
			</div>
		</>
	);
}

/** White sheet with round top corners; the rest of the page belongs inside it. */
export function StageSheet({ children, className }: { children: ReactNode; className?: string }) {
	return (
		<div className={cn('stage-sheet flex min-w-0 flex-col gap-6 px-5 pt-5 pb-4', className)}>
			{children}
		</div>
	);
}
