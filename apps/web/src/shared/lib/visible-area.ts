/** What the on-screen keyboard and the browser leave of the page, measured like `getBoundingClientRect`. */
export function visibleArea(): { top: number; height: number } {
	const viewport = window.visualViewport;
	if (!viewport) return { top: 0, height: window.innerHeight };
	// Where the page itself shrinks with the keyboard (interactive-widget=resizes-content, iOS 27),
	// offsetTop still reports the scroll position although nothing is moved out of view.
	const top = window.innerHeight <= viewport.height + 1 ? 0 : viewport.offsetTop;
	return { top, height: viewport.height };
}

/** Calls `fit` now and whenever the visible area changes; returns the clean-up. */
export function onVisibleArea(fit: () => void): () => void {
	const viewport = window.visualViewport;
	fit();
	window.addEventListener('resize', fit);
	viewport?.addEventListener('resize', fit);
	viewport?.addEventListener('scroll', fit);
	return () => {
		window.removeEventListener('resize', fit);
		viewport?.removeEventListener('resize', fit);
		viewport?.removeEventListener('scroll', fit);
	};
}
