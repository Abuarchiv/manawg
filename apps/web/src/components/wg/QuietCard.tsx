import type { ReactNode } from 'react';
import { ThingPhoto } from '@/components/ui/thing';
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
		<div className="@container">
			<div className="flex min-h-34 min-w-0 items-center gap-3 rounded-3xl bg-secondary p-[min(1.25rem,6cqw)]">
				<div className="flex min-w-0 flex-1 flex-col items-start">
					<Title
						{...(id && { id, tabIndex: -1 })}
						className="max-w-full text-2xl leading-tight font-cut text-balance break-words hyphens-auto outline-none"
					>
						{title}
					</Title>
					{children && (
						<div className="mt-1 max-w-full text-body text-pretty break-words hyphens-auto text-muted-foreground">
							{children}
						</div>
					)}
					{action && <div className="flex pt-4">{action}</div>}
				</div>
				<span aria-hidden className="flex shrink-0 @max-[14rem]:hidden">
					<ThingPhoto thing={thing} box={112} className="stage-photo @max-[19rem]:max-w-28" />
				</span>
			</div>
		</div>
	);
}
