'use client';

import { useEffect, useState } from 'react';

type Seen = Record<string, string>;

function read(key: string): Seen {
	try {
		const value: unknown = JSON.parse(localStorage.getItem(key) ?? '{}');
		return value && typeof value === 'object' ? (value as Seen) : {};
	} catch {
		return {};
	}
}

/** Up to which entry this browser has watched each flatmate's stories; `null` until storage was read. */
export function useSeenStories(wgId: string, memberId: string) {
	const key = `manawg:stories-seen:${wgId}:${memberId}`;
	const [seen, setSeen] = useState<Seen | null>(null);
	useEffect(() => setSeen(read(key)), [key]);

	function markSeen(ofMemberId: string, timestamp: string) {
		setSeen((current) => {
			if ((current?.[ofMemberId] ?? '') >= timestamp) return current;
			const next = { ...current, [ofMemberId]: timestamp };
			try {
				localStorage.setItem(key, JSON.stringify(next));
			} catch {
				// Blocked storage: the ring comes back on the next visit.
			}
			return next;
		});
	}

	return { seen, markSeen };
}
