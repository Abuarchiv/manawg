'use client';

import { type ReactNode, useLayoutEffect, useRef } from 'react';
import { cn } from '@/shared/lib/cn';
import { useKeyboardOpen } from '@/shared/lib/use-keyboard-open';

/** Quiet time after the last scroll before a focus scroll counts as finished. */
const FOCUS_SCROLL_SETTLE_MS = 150;

/**
 * The page's main action in thumb reach. By default its button becomes the round button next to the
 * tab capsule and its text stays as the accessible name; `bar` keeps wide content (an input, a
 * labelled button) above the capsule.
 */
export function ThumbAction({ children, bar = false }: { children: ReactNode; bar?: boolean }) {
	const keyboardOpen = useKeyboardOpen();
	const spacerRef = useRef<HTMLDivElement>(null);
	const actionRef = useRef<HTMLDivElement>(null);

	useLayoutEffect(() => {
		const action = actionRef.current;
		if (!action) return;
		const root = document.documentElement;

		// Toasts read --thumb-action-space so they stack above this bar instead of covering it.
		const syncHeight = () => {
			// The round button shares the row with the tab bar, so it takes no height of its own.
			if (getComputedStyle(action).getPropertyValue('--in-tab-row').trim() === '1') {
				root.style.removeProperty('--thumb-action-space');
				root.style.scrollPaddingBottom = 'calc(var(--app-nav-height, 5rem) + 0.5rem)';
				if (spacerRef.current) spacerRef.current.style.height = '0px';
				return;
			}
			const height = action.getBoundingClientRect().height;
			root.style.setProperty('--thumb-action-space', `${height + 8}px`);
			// Focus/scrollIntoView would otherwise leave fields and ⋯ menus under the fixed button.
			root.style.scrollPaddingBottom = `calc(var(--app-nav-height, 5rem) + 0.5rem + ${height + 8}px)`;
			if (spacerRef.current) {
				spacerRef.current.style.height = `${height + 12}px`;
			}
		};
		syncHeight();
		const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(syncHeight);
		observer?.observe(action);
		// A resize can move the round button above the capsule without changing its own size.
		window.addEventListener('resize', syncHeight);

		// WebKit sometimes stops a smooth focus scroll part way when a layout change lands during
		// it, leaving the focused element under this bar. Once scrolling has been quiet for a moment,
		// a covered element is scrolled clear once more.
		let settleTimer: number | undefined;
		const revealIfCovered = () => {
			const target = document.activeElement;
			if (!(target instanceof HTMLElement) || target === document.body) return;
			if (action.contains(target) || target.closest('nav, [role="dialog"]')) return;
			const rect = target.getBoundingClientRect();
			const top = action.getBoundingClientRect().top;
			if (rect.bottom > top && rect.top < top + action.offsetHeight) {
				target.scrollIntoView({ block: 'nearest', behavior: 'instant' });
			}
		};
		const settle = () => {
			window.clearTimeout(settleTimer);
			settleTimer = window.setTimeout(revealIfCovered, FOCUS_SCROLL_SETTLE_MS);
		};
		const onFocusIn = () => {
			settle();
			window.addEventListener('scroll', settle, { passive: true });
		};
		const onFocusOut = () => window.removeEventListener('scroll', settle);
		document.addEventListener('focusin', onFocusIn);
		document.addEventListener('focusout', onFocusOut);
		return () => {
			window.clearTimeout(settleTimer);
			document.removeEventListener('focusin', onFocusIn);
			document.removeEventListener('focusout', onFocusOut);
			window.removeEventListener('scroll', settle);
			observer?.disconnect();
			window.removeEventListener('resize', syncHeight);
			root.style.removeProperty('--thumb-action-space');
			root.style.removeProperty('scroll-padding-bottom');
		};
	}, []);

	return (
		<>
			<div ref={spacerRef} aria-hidden className={cn('shrink-0', bar && 'h-14')} />
			<div
				ref={actionRef}
				data-page-primary-action={bar ? 'bar' : 'round'}
				className={cn(
					'pointer-events-none fixed inset-x-0 z-40 mx-auto w-full max-w-[var(--app-nav-width)] [&>*]:pointer-events-auto',
					bar
						? 'bottom-[calc(var(--app-nav-height,5rem)+0.25rem)] px-4'
						: ['thumb-round flex justify-end px-3', keyboardOpen && 'invisible'],
				)}
			>
				{children}
			</div>
		</>
	);
}
