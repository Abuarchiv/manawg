import { type TouchEvent, useRef, useState } from 'react';
import { flushSync } from 'react-dom';

const SWIPE_MIN_PX = 56;
const SLIDE_MS = 220;

/**
 * Touch handlers for the month grid: the page follows a sideways finger with its neighbours beside
 * it; far enough, it slides on and `turn` changes the month, otherwise it slides back.
 */
export function useMonthSwipe(turn: (months: 1 | -1) => void) {
	const pageRef = useRef<HTMLDivElement>(null);
	const startRef = useRef<{ x: number; y: number } | null>(null);
	const deltaRef = useRef(0);
	// The neighbours are only there while the page moves.
	const [moving, setMoving] = useState(false);
	// The new month already slid into place; it must not come in a second time.
	const [arrived, setArrived] = useState(false);

	function end(event: TouchEvent<HTMLElement>): void {
		const delta = deltaRef.current;
		const page = pageRef.current;
		startRef.current = null;
		deltaRef.current = 0;
		if (!delta || !page) return;
		const far = event.type !== 'touchcancel' && Math.abs(delta) >= SWIPE_MIN_PX;
		const months = delta < 0 ? 1 : -1;
		const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
		const slide = page.animate(
			{ translate: [`${delta}px`, far ? `${-months * 100}%` : '0px'] },
			{
				duration: still ? 0 : SLIDE_MS,
				easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
				fill: 'forwards',
			},
		);
		page.style.translate = '';
		slide.onfinish = () => {
			flushSync(() => {
				setMoving(false);
				setArrived(far);
				if (far) turn(months);
			});
			slide.cancel();
		};
	}

	return {
		pageRef,
		moving,
		arrived,
		handlers: {
			onTouchStart: (event: TouchEvent<HTMLElement>) => {
				const touch = event.touches[0];
				startRef.current =
					touch && event.touches.length === 1 && !moving
						? { x: touch.clientX, y: touch.clientY }
						: null;
				deltaRef.current = 0;
				setArrived(false);
			},
			onTouchMove: (event: TouchEvent<HTMLElement>) => {
				const touch = event.touches[0];
				if (!startRef.current || !touch || !pageRef.current) return;
				const x = touch.clientX - startRef.current.x;
				const y = touch.clientY - startRef.current.y;
				if (deltaRef.current === 0) {
					// A mostly vertical finger scrolls the page.
					if (Math.abs(x) <= Math.abs(y)) return;
					setMoving(true);
				}
				deltaRef.current = x;
				pageRef.current.style.translate = `${x}px`;
			},
			onTouchEnd: end,
			onTouchCancel: end,
		},
	};
}
