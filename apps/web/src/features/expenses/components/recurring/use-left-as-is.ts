import { useEffect, useState } from 'react';

/** What a member put away is remembered on this device, per WG and member. */
export function useLeftAsIs(storageKey: string) {
	// Unknown until storage was read, so a row the member put away does not flash on load.
	const [left, setLeft] = useState<ReadonlySet<string> | null>(null);
	useEffect(() => {
		try {
			const stored: unknown = JSON.parse(localStorage.getItem(storageKey) ?? '[]');
			setLeft(new Set(Array.isArray(stored) ? stored.map(String) : []));
		} catch {
			setLeft(new Set());
		}
	}, [storageKey]);
	function leave(keys: string[]): void {
		const next = new Set([...(left ?? []), ...keys]);
		setLeft(next);
		try {
			localStorage.setItem(storageKey, JSON.stringify([...next]));
		} catch {
			// With blocked storage it stays put away for this view.
		}
	}
	return { left, leave };
}
