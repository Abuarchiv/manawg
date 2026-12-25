'use client';

import { type ReactNode, useEffect, useLayoutEffect, useRef } from 'react';
import { cn } from '@/shared/lib/cn';
import { useKeyboardOpen } from '@/shared/lib/use-keyboard-open';
import { useTheme } from './ThemeProvider';

/** Less than this is no change of direction. */
const TURN_PX = 12;

/**
 * Floating glass tab bar for the public shell and the WG shell; children are the NavItems. The page
 * scrolls underneath. When a page has a round main action (ThumbAction), the capsule leaves room for
 * it on the right. Publishes its height as --app-nav-height, including the safe area.
 */
export function AppBottomNav({ label, children }: { label: string; children: ReactNode }) {
	const ref = useRef<HTMLElement>(null);
	// iOS keeps fixed bars at the layout viewport, so with the keyboard open the bar floats mid-screen.
	// Hidden by collapsing to zero height at the viewport bottom (not display:none): a display:none
	// element reports an all-zero rect, and the chat frame fit would then reserve the whole
	// visible height for it and collapse to 0px. A zero-height rect at the bottom reserves nothing.
	const keyboardOpen = useKeyboardOpen();
	useLayoutEffect(() => {
		const nav = ref.current;
		const frame = nav?.parentElement;
		if (!nav || !frame) return;
		const root = nav.ownerDocument.documentElement;
		const measure = () => {
			const height = `${nav.getBoundingClientRect().height}px`;
			frame.style.setProperty('--app-nav-height', height);
			root.style.setProperty('--app-nav-height', height);
		};
		measure();
		const observer = new ResizeObserver(measure);
		observer.observe(nav);
		return () => {
			observer.disconnect();
			frame.style.removeProperty('--app-nav-height');
			root.style.removeProperty('--app-nav-height');
		};
	}, []);
	// Reading down, the bar steps back; the way up brings it to full size again.
	useEffect(() => {
		const root = document.documentElement;
		let last = window.scrollY;
		const onScroll = () => {
			const y = window.scrollY;
			if (y > 0 && Math.abs(y - last) < TURN_PX) return;
			root.toggleAttribute('data-nav-small', y > last && y > TURN_PX);
			last = y;
		};
		window.addEventListener('scroll', onScroll, { passive: true });
		return () => {
			window.removeEventListener('scroll', onScroll);
			root.removeAttribute('data-nav-small');
		};
	}, []);
	return (
		<nav
			ref={ref}
			aria-label={label}
			data-app-chrome
			className={cn(
				'scroll-edge-bottom pointer-events-none fixed inset-x-0 bottom-0 z-30 mx-auto w-full min-w-0 max-w-[var(--app-nav-width)] px-(--tab-row-inset)',
				keyboardOpen
					? 'invisible h-0 overflow-hidden pb-0'
					: 'pt-2 pb-[max(0.75rem,calc(var(--safe-area-bottom,0px)-0.375rem))]',
			)}
		>
			{/* Safari tints its toolbar with the colour at this edge. It turns the gradient into grey
			    and ignores strips thinner than 6px, and keeps the first colour it saw for an element. */}
			<span
				key={useTheme().resolvedTheme}
				aria-hidden
				className="pointer-events-none fixed inset-x-0 bottom-0 z-1 h-1.5 bg-background"
			/>
			<div className="tab-capsule glass pointer-events-auto rounded-full p-[4px]">
				<ul className="tab-list relative grid auto-cols-fr grid-flow-col">{children}</ul>
			</div>
		</nav>
	);
}
