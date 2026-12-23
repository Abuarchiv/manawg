import { type RefObject, useEffect } from 'react';

/**
 * Ends the chat frame at the bottom of what is visible: above the keyboard, and below a banner that
 * unfolds over it. MessageScroller still owns all history scroll positioning.
 */
export function useChatViewportFit(chatRootRef: RefObject<HTMLElement | null>): void {
	// biome-ignore lint/correctness/useExhaustiveDependencies: the ref object is stable
	useEffect(() => {
		const viewport = window.visualViewport;
		const resolveFrame = (): HTMLElement | null =>
			chatRootRef.current?.closest<HTMLElement>('[data-chat-frame]') ?? null;
		let frame = resolveFrame();
		if (!frame) return;
		let shift = 0;

		function resize() {
			// Re-resolved: a re-render must not leave the listeners pointing at a detached node.
			if (!frame?.isConnected) frame = resolveFrame();
			if (!frame) return;
			// When the layout viewport shrinks with the keyboard (interactive-widget=resizes-content,
			// iOS 27), offsetTop still reports the page scroll and would push the frame out of
			// view. Then there is no pan, only normal scrolling.
			const top =
				viewport && window.innerHeight <= viewport.height + 1 ? 0 : (viewport?.offsetTop ?? 0);
			const bottom = top + (viewport?.height ?? window.innerHeight);
			// The pan scrolls the frame's top (header, first messages) out of sight, so a
			// short chat looks empty. Pin the frame's top to the visible top instead.
			const base = frame.getBoundingClientRect().top - shift;
			shift = Math.max(0, top - base);
			frame.style.position = shift ? 'relative' : '';
			frame.style.top = shift ? `${shift}px` : '';
			frame.style.height = `${Math.max(0, bottom - base - shift)}px`;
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

		resize();
		window.addEventListener('resize', resize);
		viewport?.addEventListener('resize', resize);
		viewport?.addEventListener('scroll', resize);
		return () => {
			banners.disconnect();
			arrivals.disconnect();
			window.removeEventListener('resize', resize);
			viewport?.removeEventListener('resize', resize);
			viewport?.removeEventListener('scroll', resize);
		};
	}, []);
}
