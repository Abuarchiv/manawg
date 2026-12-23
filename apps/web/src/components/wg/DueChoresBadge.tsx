'use client';

import { segmentCountStatus } from '@/components/wg/segment-count-status';
import { useDashboardCounts } from '@/components/wg/use-wg-counts';
import { useMessage } from '@/shared/i18n/message';

/** Number of the viewer's chores that are due, on the tab of the cleaning plan. */
export function DueChoresBadge() {
	const message = useMessage();
	const { chores } = useDashboardCounts();
	const status = chores?.count ? segmentCountStatus(chores) : null;
	if (!status || !chores?.count) return null;
	return (
		<>
			<span
				aria-hidden
				className="absolute top-0.5 left-1/2 ml-1 flex h-4.5 min-w-4.5 items-center justify-center rounded-full bg-yellow px-1 text-[0.6875rem] leading-none font-bold text-on-yellow motion-safe:animate-in motion-safe:zoom-in-50"
			>
				{chores.count > 9 ? '9+' : chores.count}
			</span>
			<span className="sr-only">, {message(status)}</span>
		</>
	);
}
