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
		let top = 0;
		let height = 0;
		let atEnd = false;
		const remember = () => {
			top = view.scrollTop;
			height = view.clientHeight;
			atEnd = view.scrollHeight - height - top <= 1;
		};
		remember();
		const observer = new ResizeObserver(() => {
			// A position that changed in the same frame was chosen by a jump, a send or the browser.
			if (view.scrollTop === top) {
				view.scrollTop = atEnd ? view.scrollHeight : top + height - view.clientHeight;
			}
			remember();
		});
		observer.observe(view);
		if (view.firstElementChild) observer.observe(view.firstElementChild);
		view.addEventListener('scroll', remember, { passive: true });
		return () => {
			observer.disconnect();
			view.removeEventListener('scroll', remember);
		};
	}, [scrollRef]);
}
