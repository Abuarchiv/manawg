import { useCallback, useRef } from 'react';

/**
 * Callback ref that publishes the element's live height as a CSS variable on <html> and
 * removes it again on unmount, so sticky chrome elsewhere can offset itself below the element.
 * With very large text the element would take much of the screen: then it is marked `data-flow`,
 * scrolls away with the page and nothing has to leave room for it.
 */
export function usePublishHeight(cssVar: `--${string}`): (el: HTMLElement | null) => void {
	const observerRef = useRef<ResizeObserver | null>(null);
	return useCallback(
		(el) => {
			observerRef.current?.disconnect();
			observerRef.current = null;
			const root = document.documentElement;
			if (!el) {
				root.style.removeProperty(cssVar);
				return;
			}
			const measure = () => {
				const { height } = el.getBoundingClientRect();
				const flows = height > window.innerHeight * 0.15;
				el.toggleAttribute('data-flow', flows);
				root.style.setProperty(cssVar, `${flows ? 0 : height}px`);
			};
			measure();
			observerRef.current = new ResizeObserver(measure);
			observerRef.current.observe(el);
		},
		[cssVar],
	);
}
