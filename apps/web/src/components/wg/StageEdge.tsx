'use client';

import { useEffect, useRef } from 'react';

/**
 * Safari paints the area behind the clock in the background colour of whatever is fixed at the top
 * edge, not in theme-color. This strip carries the colour of the stage up there. Safari keeps the
 * first colour it saw for an element, so the strip has to go, not fade, once the stage has left.
 */
export function StageEdge() {
	const strip = useRef<HTMLSpanElement>(null);
	useEffect(() => {
		const stage = strip.current?.nextElementSibling;
		if (!stage) return;
		const header = document.querySelector('.app-header')?.getBoundingClientRect().bottom ?? 0;
		const observer = new IntersectionObserver(
			([entry]) => {
				if (strip.current && entry) strip.current.hidden = !entry.isIntersecting;
			},
			// The moment the header turns white, see `header-paper` in globals.css.
			{ rootMargin: `-${Math.max(0, Math.round(header) + 20)}px 0px 0px` },
		);
		observer.observe(stage);
		return () => observer.disconnect();
	}, []);
	return <span ref={strip} aria-hidden className="stage-edge" />;
}
