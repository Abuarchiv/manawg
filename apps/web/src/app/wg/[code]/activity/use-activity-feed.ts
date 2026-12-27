'use client';

import { useEffect, useRef, useState } from 'react';
import type { ActivityItem } from '@/composition/activity';
import { wgLoadError } from '@/core/guards/load-errors';
import { hideStaleNetworkError } from '@/core/sync/collection-overlay';
import { useSyncedCollection } from '@/core/sync/use-synced-collection';
import { useMessage } from '@/shared/i18n/message';

interface ActivityResponse {
	items: ActivityItem[];
}

/**
 * The newest `limit` activity entries of a WG, kept fresh by polling. Raising `limit` fetches a
 * larger page under a new cache key; the rows already shown stay on screen until the larger page
 * lands.
 */
export function useActivityFeed({
	shareCode,
	memberId,
	limit,
}: {
	shareCode: string;
	memberId: string;
	limit: number;
}) {
	const message = useMessage();
	const url = `/api/wg/${encodeURIComponent(shareCode)}/activity?limit=${limit}`;
	const { data, items, initialLoading, refreshing, loadError, load } = useSyncedCollection<
		ActivityResponse,
		ActivityItem
	>({
		url,
		memberId,
		select: (response) => response.items,
		assemble: (nextItems) => ({ items: nextItems }),
		getId: (item) => item.id,
		describeError: (error) =>
			message(wgLoadError({ key: 'activity.error.lead' }, error.status, error.error)),
		hideError: hideStaleNetworkError,
	});

	// Under a fresh cache key there is no response yet, but the rows of the last one are still here.
	const [loaded, setLoaded] = useState(data !== undefined);
	if (data && !loaded) setLoaded(true);

	// A new limit is a new URL: the cached fetch starts it, this marks the page as refreshing.
	const loadedUrlRef = useRef(url);
	const [answeredUrl, setAnsweredUrl] = useState<string | null>(null);
	useEffect(() => {
		if (loadedUrlRef.current === url) return;
		loadedUrlRef.current = url;
		void load({ silent: true }).then(() => setAnsweredUrl(url));
	}, [url, load]);

	return {
		items,
		loaded,
		/** Until the rows of this limit are here, those of the smaller one stay on screen. */
		complete: data !== undefined,
		/** They did not come, also offline, where `error` stays silent. */
		failed: data === undefined && answeredUrl === url && !refreshing,
		loading: initialLoading || refreshing,
		error: loadError,
		reload: () => void load({ silent: true }),
	};
}
