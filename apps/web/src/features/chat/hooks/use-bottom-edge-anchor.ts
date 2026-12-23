import { type RefObject, useEffect } from 'react';

/**
 * Keeps the lowest visible message right above the composer when the keyboard, the reply row or a
 * long draft takes room from the history, and the end in view when the history itself grows.
 * MessageScroller does both only while it follows the end, and a slightly moved tap on a message
 * already stops that. Safari has no scroll anchoring that would help out.
 */
export function useBottomEdgeAnchor(scrollRef: RefObject<HTMLElement | null>): void {
	useEffect(() => {
		const view = scrollRef.current;
		if (!view || typeof ResizeObserver === 'undefined') return;
		let top = view.scrollTop;
		// The field lies over the end of the history, which leaves that much room free there.
		const free = () =>
			view.clientHeight -
			(view.firstElementChild
				? Number.parseFloat(getComputedStyle(view.firstElementChild).paddingBottom)
				: 0);
		let whole = view.clientHeight;
		let height = free();
		let total = view.scrollHeight;
		const observer = new ResizeObserver(() => {
			// Exactly at the end of what was there before, even when a send went there only just now.
			// Further down means older messages came in above and the scroller moved on with them.
			if (Math.abs(view.scrollTop + whole - total) <= 1) view.scrollTop = view.scrollHeight;
			// Any other position that changed in the same frame was chosen by a jump or the browser.
			else if (view.scrollTop === top) view.scrollTop = top + height - free();
			top = view.scrollTop;
			whole = view.clientHeight;
			height = free();
			total = view.scrollHeight;
		});
		// Only the position: the history may have grown already when the scroll is reported.
		const onScroll = () => {
			top = view.scrollTop;
		};
		observer.observe(view);
		if (view.firstElementChild) {
			// With the padding: it changes with the height of the field.
			observer.observe(view.firstElementChild, { box: 'border-box' });
		}
		view.addEventListener('scroll', onScroll, { passive: true });
		return () => {
			observer.disconnect();
			view.removeEventListener('scroll', onScroll);
		};
	}, [scrollRef]);
}
