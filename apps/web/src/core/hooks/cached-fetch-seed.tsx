'use client';

import { createContext, type ReactNode, useState } from 'react';
import { type CachedSnapshot, cacheKey, loadedSnapshot, seedCache } from './cached-fetch-store';

/** What the server already read for one cached URL. */
export const CachedFetchSeedContext = createContext<{
	key: string;
	snapshot: CachedSnapshot<unknown>;
} | null>(null);

/**
 * Hands a server read to `useCachedFetch`, so the first HTML shows it and hydration keeps it. The
 * hook still refreshes on mount: the page may have loaded its data before the change-poll baseline.
 */
export function CachedFetchSeed({
	url,
	memberId,
	data,
	children,
}: {
	url: string;
	memberId: string;
	data: unknown;
	children: ReactNode;
}) {
	const [seed] = useState(() => {
		const key = cacheKey(url, memberId);
		const snapshot = loadedSnapshot(data);
		// Never on the server: its module state is shared by everyone's requests.
		if (typeof window !== 'undefined') seedCache(key, snapshot);
		return { key, snapshot };
	});
	return <CachedFetchSeedContext value={seed}>{children}</CachedFetchSeedContext>;
}
