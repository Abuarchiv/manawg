'use client';

import { useEffect, useRef, useState } from 'react';
import { LogoMark } from '@/components/ui/LogoMark';
import { cn } from '@/shared/lib/cn';
import { haptic } from '@/shared/lib/haptics';

const THRESHOLD = 72;
const MAX_PULL = 96;
/** Movement in px before the direction of a touch is decided. */
const SLOP = 8;

/** True when the touch starts inside something that scrolls on its own or sits in an open overlay. */
function blocked(target: EventTarget | null): boolean {
	if (!(target instanceof Element)) return true;
	if (target.closest('[role="dialog"], [role="alertdialog"], input, textarea, select')) return true;
	for (let el: Element | null = target; el && el !== document.body; el = el.parentElement) {
		if (el.scrollTop > 0) return true;
	}
	return false;
}

/**
 * Pull down at the top of a WG page to reload its data: the page follows the finger and the brand
 * mark grows in the gap. The page has no native pull-to-refresh (overscroll-behavior: none, and
 * installed iOS apps never had one). Every data hook already reloads on window focus, so a release
 * past the threshold replays that focus event.
 */
export function PullToRefresh() {
	const [pull, setPull] = useState(0);
	const [busy, setBusy] = useState(false);
	const start = useRef<{ x: number; y: number; decided: boolean } | null>(null);
	const pullRef = useRef(0);

	useEffect(() => {
		const set = (v: number) => {
			pullRef.current = v;
			setPull(v);
		};
		const onStart = (e: TouchEvent) => {
			const [touch] = e.touches;
			start.current =
				touch && e.touches.length === 1 && window.scrollY <= 0 && !blocked(e.target)
					? { x: touch.clientX, y: touch.clientY, decided: false }
					: null;
		};
		const onMove = (e: TouchEvent) => {
			const from = start.current;
			const [touch] = e.touches;
			if (!from || !touch) return;
			const dx = Math.abs(touch.clientX - from.x);
			const dy = touch.clientY - from.y;
			if (!from.decided) {
				if (Math.max(dx, Math.abs(dy)) < SLOP) return;
				from.decided = true;
				// A swipe on a row must not move the page.
				if (dx > dy) {
					start.current = null;
					return;
				}
			}
			if (dy <= 0 || window.scrollY > 0) {
				start.current = null;
				set(0);
				return;
			}
			const next = Math.min(MAX_PULL, (dy - SLOP) * 0.5);
			if (pullRef.current < THRESHOLD && next >= THRESHOLD) haptic('light');
			set(next);
		};
		const onEnd = () => {
			if (!start.current) return;
			start.current = null;
			if (pullRef.current >= THRESHOLD) {
				setBusy(true);
				window.dispatchEvent(new Event('focus'));
				window.setTimeout(() => setBusy(false), 900);
			}
			set(0);
		};
		document.addEventListener('touchstart', onStart, { passive: true });
		document.addEventListener('touchmove', onMove, { passive: true });
		document.addEventListener('touchend', onEnd);
		document.addEventListener('touchcancel', onEnd);
		return () => {
			document.removeEventListener('touchstart', onStart);
			document.removeEventListener('touchmove', onMove);
			document.removeEventListener('touchend', onEnd);
			document.removeEventListener('touchcancel', onEnd);
		};
	}, []);

	const progress = busy ? 1 : Math.min(1, pull / THRESHOLD);
	return (
		<div
			aria-hidden
			data-pull-to-refresh
			className={cn(
				'flex items-end justify-center overflow-hidden bg-background has-[+[data-app-shell]_.stage-edge:not([hidden])]:bg-(--stage-top)',
				// The finger moves the page itself; only the way back is animated.
				pull === 0 &&
					'transition-[height] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none',
			)}
			style={{ height: busy ? THRESHOLD * 0.85 : pull }}
		>
			<LogoMark
				size={38}
				tile={false}
				loading={busy}
				className={cn(
					'mb-3 transition-[scale,opacity] duration-200 ease-out',
					progress < 1 && 'opacity-60',
				)}
				style={{ scale: progress < 1 ? 0.35 + progress * 0.5 : 1 }}
			/>
		</div>
	);
}
