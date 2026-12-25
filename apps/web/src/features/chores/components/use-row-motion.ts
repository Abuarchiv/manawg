import { useLayoutEffect, useRef } from 'react';

const TIMING = { duration: 300, easing: 'cubic-bezier(0.3, 0, 0.1, 1)' } as const;

/**
 * The element grows or shrinks to its new height when `view` changes, instead of jumping. With
 * `appear` it unfolds when it turns up in a plan that is already on screen.
 */
export function useSmoothHeight<T extends HTMLElement>(view: string, appear = false) {
	const ref = useRef<T>(null);
	const last = useRef({ view: appear ? '' : view, height: 0 });
	useLayoutEffect(() => {
		const node = ref.current;
		if (!node) return;
		const from = last.current;
		last.current = { view, height: node.offsetHeight };
		if (from.view === view) return;
		if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
		node.animate(
			[from, last.current].map(({ height }) => ({ height: `${height}px`, overflow: 'clip' })),
			TIMING,
		);
	});
	return ref;
}
