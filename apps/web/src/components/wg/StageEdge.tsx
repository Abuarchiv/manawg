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
		const observer = new IntersectionObserver(
			([entry]) => {
				if (strip.current && entry) strip.current.hidden = !entry.isIntersecting;
			},
			// The white sheet covers the last part of the stage and arrives before it is gone.
			{ rootMargin: '-72px 0px 0px' },
		);
		observer.observe(stage);
		return () => observer.disconnect();
	}, []);
	return <span ref={strip} aria-hidden className="stage-edge" />;
}
