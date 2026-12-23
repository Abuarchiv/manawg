import type { ReactNode } from 'react';
import { LEAD_CARD, LEAD_TITLE, LEAD_WORDS, LeadPhoto } from '@/components/wg/lead-card';
import { cn } from '@/shared/lib/cn';
import type { Thing } from '@/shared/things';

/**
 * A page with nothing to do on it: nothing entered yet, everything settled, a free day. A few words,
 * one thing beside them and at most one button.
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
		<div className={cn(LEAD_CARD, 'justify-center bg-secondary')}>
			<LeadPhoto thing={thing} />
			<Title
				{...(id && { id, tabIndex: -1 })}
				className={cn(LEAD_TITLE, LEAD_WORDS, 'text-balance outline-none')}
			>
				{title}
			</Title>
			{children && (
				<div
					className={cn(
						LEAD_WORDS,
						'mt-1 text-meta text-pretty break-words hyphens-auto text-muted-foreground',
					)}
				>
					{children}
				</div>
			)}
			{action && <div className="flex pt-4">{action}</div>}
		</div>
	);
}
