'use client';

import { segmentCountStatus } from '@/components/wg/segment-count-status';
import {
	countState,
	type SegmentCount,
	useChatUnreadCount,
	useDueChoresCount,
} from '@/components/wg/use-wg-counts';
import { useWgChange } from '@/core/sync/wg-changes';
import { useMessage } from '@/shared/i18n/message';

/** Number on a tab, as every phone shows it; screen readers hear what it counts. */
function TabBadge({ entry, exactCount }: { entry: SegmentCount; exactCount?: number }) {
	const message = useMessage();
	const status = entry.count ? segmentCountStatus({ ...entry, exactCount }) : null;
	if (!status || !entry.count) return null;
	const count = exactCount ?? entry.count;
	return (
		<>
			<span
				aria-hidden
				className="absolute top-0.5 left-1/2 ml-1 flex h-[min(1.125rem,22px)] min-w-[min(1.125rem,22px)] items-center justify-center rounded-full bg-yellow px-1 text-[length:min(0.6875rem,13px)] leading-none font-bold text-on-yellow motion-safe:animate-in motion-safe:zoom-in-50"
			>
				{count > 9 ? '9+' : count}
			</span>
			<span className="sr-only">, {message(status)}</span>
		</>
	);
}

/** The viewer's chores that are due, on the tab of the plan. */
export function DueChoresBadge() {
	return <TabBadge entry={useDueChoresCount()} />;
}

/** Messages nobody has opened yet, on the tab of the chat. */
export function UnreadBadge() {
	const { data, error, refresh } = useChatUnreadCount();
	useWgChange('chat', refresh, { isStale: () => error });
	return (
		// Always there, so that a new message is read out when the number changes.
		<span aria-live="polite" aria-atomic="true">
			<TabBadge
				entry={{
					count: data?.count,
					hint: 'unread',
					state: countState(data, error),
					overflow: data?.overflow,
				}}
				{...(data?.exactCount === undefined ? {} : { exactCount: data.exactCount })}
			/>
		</span>
	);
}
