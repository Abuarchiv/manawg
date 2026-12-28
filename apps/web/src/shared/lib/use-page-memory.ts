import { useCallback, useLayoutEffect, useState } from 'react';

/**
 * State of a page that is still there when the browser's back button returns to it. It belongs to
 * that one visit: the same page opened from a link starts with `initial` again.
 */
export function usePageMemory<T>(key: string, initial: T) {
	const [value, setValue] = useState(initial);
	// Not read during render: the server does not know it, and the entry of a new page is not there yet.
	useLayoutEffect(() => {
		const kept = window.history.state?.[key];
		if (kept !== undefined) setValue(kept);
	}, [key]);
	const keep = useCallback(
		(next: T) => {
			setValue(next);
			try {
				window.history.replaceState({ ...window.history.state, [key]: next }, '');
			} catch {
				// Safari takes 100 of these in 30 seconds; the page works on without its memory.
			}
		},
		[key],
	);
	return [value, keep] as const;
}
