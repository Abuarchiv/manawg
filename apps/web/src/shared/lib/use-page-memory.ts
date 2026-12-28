import { useCallback, useLayoutEffect, useState } from 'react';

function remember(key: string, value: unknown) {
	try {
		window.history.replaceState({ ...window.history.state, [key]: value }, '');
	} catch {
		// Safari takes 100 of these in 30 seconds; the page works on without its memory.
	}
	// Chosen in an open sheet, this is the sheet's own entry, which goes when it closes.
	if (window.history.state?.overlayId === undefined) return;
	const url = window.location.href;
	window.addEventListener(
		'popstate',
		() => {
			if (window.location.href === url) remember(key, value);
		},
		{ once: true },
	);
}

/**
 * State of a page that is still there after a reload and when the browser's back button returns to
 * it. It belongs to that one visit: the same page opened from a link starts with `initial` again.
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
			remember(key, next);
		},
		[key],
	);
	return [value, keep] as const;
}
