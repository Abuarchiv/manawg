import type { ReactNode } from 'react';

/**
 * Scrolling middle and fixed foot of a sheet. With large text the foot scrolls along, because it
 * would leave no room for what is being written.
 */
export function SheetBody({ children, footer }: { children: ReactNode; footer: ReactNode }) {
	return (
		<div className="@container flex min-h-0 flex-1 flex-col">
			<div className="flex min-h-0 flex-1 flex-col @max-[14rem]:overflow-y-auto">
				<div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-5 pt-1 pb-5 @max-[14rem]:flex-none @max-[14rem]:overflow-visible">
					{children}
				</div>
				{footer}
			</div>
		</div>
	);
}
