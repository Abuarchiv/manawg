'use client';

import { useEffect } from 'react';
import { cacheKey, readCachedSnapshot } from '@/core/hooks/cached-fetch-store';
import { prefetchCachedFetch } from '@/core/hooks/use-cached-fetch';
import type { ShoppingItem } from '@/features/shopping/components/shopping-types';
import { keepList, keepListsAfterSync } from '@/features/shopping/kept-list';

/**
 * Warms the tab data in idle time: the first switch into Household/Money/Together then
 * renders from the useCachedFetch cache instead of starting its fetch after the page JS.
 */
export function useTabWarmup(wg: { id: string; shareCode: string }, memberId?: string) {
	const { id, shareCode } = wg;
	useEffect(keepListsAfterSync, []);
	useEffect(() => {
		if (!memberId) return;
		const connection = (navigator as Navigator & { connection?: { saveData?: boolean } })
			.connection;
		if (connection?.saveData) return;
		const base = `/api/wg/${encodeURIComponent(shareCode)}`;
		const options = { memberId };
		const warm = () => {
			// Kept for the offline page, so the list is there in the shop without having been opened.
			const shopping = `${base}/shopping`;
			void prefetchCachedFetch<{ items: ShoppingItem[] }>(shopping, options).then(() => {
				const { data } = readCachedSnapshot<{ items: ShoppingItem[] }>(
					cacheKey(shopping, memberId),
				);
				if (data) keepList({ id, shareCode }, memberId, data.items);
			});
			for (const path of [
				'chores',
				'absences',
				'expenses',
				'recurring-expenses',
				'announcements',
			]) {
				void prefetchCachedFetch(`${base}/${path}`, options);
			}
			// Evaluate the tab page chunks now: on the first switch the route only has to render
			// (the page modules are already installed), instead of download + parse + render.
			for (const load of [
				() => import('@/app/wg/[code]/chores/page'),
				() => import('@/app/wg/[code]/shopping/page'),
				() => import('@/app/wg/[code]/expenses/page'),
				() => import('@/app/wg/[code]/pinboard/page'),
				() => import('@/features/chat/components/ChatView'),
			]) {
				load().catch(() => undefined);
			}
		};
		const idle = 'requestIdleCallback' in window;
		const handle = idle
			? window.requestIdleCallback(warm, { timeout: 4000 })
			: window.setTimeout(warm, 1500);
		return () => {
			if (idle) window.cancelIdleCallback(handle);
			else window.clearTimeout(handle);
		};
	}, [id, shareCode, memberId]);
}
