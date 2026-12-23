import { type RefObject, useEffect } from 'react';
import { onVisibleArea, visibleArea } from '@/shared/lib/visible-area';

/**
 * Ends the chat frame at the bottom of what is visible: above the keyboard, and below a banner that
 * unfolds over it. MessageScroller still owns all history scroll positioning.
 */
export function useChatViewportFit(chatRootRef: RefObject<HTMLElement | null>): void {
	// biome-ignore lint/correctness/useExhaustiveDependencies: the ref object is stable
	useEffect(() => {
		const resolveFrame = (): HTMLElement | null =>
			chatRootRef.current?.closest<HTMLElement>('[data-chat-frame]') ?? null;
		let frame = resolveFrame();
		if (!frame) return;
		let shift = 0;

		function resize() {
			// Re-resolved: a re-render must not leave the listeners pointing at a detached node.
			if (!frame?.isConnected) frame = resolveFrame();
			if (!frame) return;
			const { top, height } = visibleArea();
			// The pan scrolls the frame's top (header, first messages) out of sight, so a
			// short chat looks empty. Pin the frame's top to the visible top instead.
			const base = frame.getBoundingClientRect().top - shift;
			shift = Math.max(0, top - base);
			frame.style.position = shift ? 'relative' : '';
			frame.style.top = shift ? `${shift}px` : '';
			frame.style.height = `${Math.max(0, top + height - base - shift)}px`;
		}

		// The offline and session banners sit above the frame. They unfold over a few frames, so their
		// size has to be followed, not only their arrival.
		const shell = frame.closest('main')?.parentElement;
		const banners = new ResizeObserver(resize);
		const watchBanners = () => {
			banners.disconnect();
			for (const element of shell?.children ?? [])
				if (element.localName !== 'main') banners.observe(element);
		};
		const arrivals = new MutationObserver(watchBanners);
		if (shell) arrivals.observe(shell, { childList: true });
		watchBanners();

		const stop = onVisibleArea(resize);
		return () => {
			banners.disconnect();
			arrivals.disconnect();
			stop();
		};
	}, []);
}
