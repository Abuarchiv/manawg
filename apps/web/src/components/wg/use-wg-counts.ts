'use client';

import { useCallback, useEffect } from 'react';
import { useWg } from '@/components/wg/WgContextProvider';
import { useCachedFetch } from '@/core/hooks/use-cached-fetch';
import { countOwnDueChores, type DueChoreRef } from './own-due-chores';

/** The part of the dashboard read (`GET /api/wg/<code>/dashboard`) the segment counts use. */
interface DashboardCountsRead {
	openShoppingCount: number;
	dueChores: DueChoreRef[];
	dueRecurringExpenses: unknown[];
}

export type SegmentCountState = 'ready' | 'loading' | 'unavailable' | 'stale';

export type CountHint = 'open' | 'due' | 'yourDue' | 'unread';

export interface SegmentCount {
	count: number | undefined;
	hint: CountHint;
	state: SegmentCountState;
	overflow?: boolean | undefined;
}

interface ChatUnreadCount {
	count: number;
	overflow: boolean;
	/** Absent in cached responses that carry no exact total. */
	exactCount?: number | undefined;
}

export interface ChatUnreadSnapshot {
	data: ChatUnreadCount | undefined;
	error: boolean;
	refresh: () => void;
}

const CHAT_READ_CONFIRMED_EVENT = 'manawg:chat-read-confirmed';

/** Refresh the shared unread count only after the read endpoint confirms it. */
export function notifyChatReadConfirmed(shareCode: string): void {
	if (typeof window === 'undefined') return;
	window.dispatchEvent(new CustomEvent(CHAT_READ_CONFIRMED_EVENT, { detail: { shareCode } }));
}

export function useChatUnreadCount(): ChatUnreadSnapshot {
	const { wg, identity } = useWg();
	const encodedShareCode = encodeURIComponent(wg.shareCode);
	const chat = useCachedFetch<ChatUnreadCount>(`/api/wg/${encodedShareCode}/chat/unread-count`, {
		memberId: identity.memberId,
	});
	const refresh = useCallback(() => void chat.refresh(), [chat.refresh]);

	useEffect(() => {
		const refreshAfterRead = (event: Event): void => {
			const detail = (event as CustomEvent<{ shareCode?: unknown }>).detail;
			if (detail?.shareCode === wg.shareCode) refresh();
		};
		window.addEventListener(CHAT_READ_CONFIRMED_EVENT, refreshAfterRead);
		return () => window.removeEventListener(CHAT_READ_CONFIRMED_EVENT, refreshAfterRead);
	}, [refresh, wg.shareCode]);

	return { data: chat.data, error: chat.error !== undefined, refresh };
}

/** Unread messages on the installed app icon (Badging API: Chrome, Edge, home screen apps in Safari 17). */
export function useAppIconBadge(): void {
	const count = useChatUnreadCount().data?.count;
	useEffect(() => {
		if (count === undefined || !('setAppBadge' in navigator)) return;
		void (count > 0 ? navigator.setAppBadge(count) : navigator.clearAppBadge()).catch(() => {});
	}, [count]);
	// The badge belongs to the device: leaving the flat (sign-out, session end, list of flats) must not keep it.
	useEffect(
		() => () => {
			if ('clearAppBadge' in navigator) void navigator.clearAppBadge().catch(() => {});
		},
		[],
	);
}

export function countState<T>(data: T | undefined, error: unknown): SegmentCountState {
	if (data !== undefined) return error ? 'stale' : 'ready';
	return error ? 'unavailable' : 'loading';
}

/** Shared, member-scoped dashboard reads for household and finance counts. */
export function useDashboardCounts(): Record<string, SegmentCount> {
	const { wg, identity } = useWg();
	const encodedShareCode = encodeURIComponent(wg.shareCode);
	const dashboard = useCachedFetch<DashboardCountsRead>(`/api/wg/${encodedShareCode}/dashboard`, {
		memberId: identity.memberId,
	});

	const dashboardState = countState(dashboard.data, dashboard.error);
	const ownDueCount = dashboard.data
		? countOwnDueChores(dashboard.data.dueChores, identity.memberId)
		: undefined;
	return {
		shopping: {
			count: dashboard.data?.openShoppingCount,
			hint: 'open',
			state: dashboardState,
		},
		chores: { count: ownDueCount, hint: 'yourDue', state: dashboardState },
		recurring: {
			count: dashboard.data?.dueRecurringExpenses.length,
			hint: 'due',
			state: dashboardState,
		},
	};
}
