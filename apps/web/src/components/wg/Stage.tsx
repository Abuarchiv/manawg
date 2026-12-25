import type { ReactNode } from 'react';
import { cn } from '@/shared/lib/cn';
import { StageEdge } from './StageEdge';

/**
 * Coloured top of a page outside the flat, and of a page that broke. It runs up behind the header
 * and the status bar, and the white StageSheet below slides over it. Pages of a flat have none:
 * there the colour comes from what is on them.
 */
export function Stage({ children, className }: { children: ReactNode; className?: string }) {
	return (
		<>
			<StageEdge />
			<div data-stage className="stage">
				<div className={cn('stage-content relative flex min-w-0 flex-col px-5', className)}>
					{children}
				</div>
			</div>
		</>
	);
}

/** The body of a page. Below a stage it is a white sheet with round top corners. */
export function StageSheet({ children, className }: { children: ReactNode; className?: string }) {
	return (
		<div className={cn('stage-sheet flex min-w-0 flex-col gap-6 px-5 pt-1 pb-4', className)}>
			{children}
		</div>
	);
}
