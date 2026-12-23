import { type PointerEvent, useRef } from 'react';

const SLOP_PX = 10;
const TURN_PX = 56;
/** Degrees the leaf lifts per pixel of finger travel; at 90 it stands on edge. */
const DEG_PER_PX = 0.55;
const MAX_DEG = 90;
/** The click that ends a swipe must not pick a day as well. */
const CLICK_SWALLOW_MS = 400;

/**
 * Turns the front leaf of the calendar with the finger: left lifts it to show the next week, right
 * lays it back. Touch only; the arrow on the leaf does the same. The leaf moves through its style,
 * so a drag does not re-render the days.
 */
export function useLeafTurn(turned: boolean, onTurn: (turned: boolean) => void) {
	const leafRef = useRef<HTMLDivElement>(null);
	const drag = useRef<{ x: number; y: number; dx: number; active: boolean } | null>(null);
	const swallowUntil = useRef(0);

	function end(event: PointerEvent, commit: boolean) {
		const current = drag.current;
		drag.current = null;
		if (!current?.active) return;
		swallowUntil.current = event.timeStamp + CLICK_SWALLOW_MS;
		// Without the inline style the leaf falls to where its class puts it.
		leafRef.current?.removeAttribute('style');
		if (commit && Math.abs(current.dx) >= TURN_PX) onTurn(!turned);
	}

	return {
		leafRef,
		handlers: {
			onPointerDown(event: PointerEvent) {
				if (event.pointerType === 'mouse' || !event.isPrimary) return;
				drag.current = { x: event.clientX, y: event.clientY, dx: 0, active: false };
			},
			onPointerMove(event: PointerEvent) {
				const current = drag.current;
				const leaf = leafRef.current;
				if (!current || !leaf) return;
				const dx = event.clientX - current.x;
				if (!current.active) {
					if (Math.abs(dx) < SLOP_PX) return;
					if (Math.abs(dx) < Math.abs(event.clientY - current.y) * 1.5) {
						drag.current = null;
						return;
					}
					current.active = true;
					event.currentTarget.setPointerCapture(event.pointerId);
				}
				current.dx = turned ? Math.max(0, dx) : Math.min(0, dx);
				const lift = Math.min(MAX_DEG, Math.abs(current.dx) * DEG_PER_PX);
				leaf.style.transition = 'none';
				leaf.style.visibility = 'visible';
				leaf.style.transform = `rotateX(${turned ? MAX_DEG - lift : lift}deg)`;
			},
			onPointerUp: (event: PointerEvent) => end(event, true),
			onPointerCancel: (event: PointerEvent) => end(event, false),
			onClickCapture(event: React.MouseEvent) {
				if (event.timeStamp > swallowUntil.current) return;
				event.preventDefault();
				event.stopPropagation();
			},
		},
	};
}
