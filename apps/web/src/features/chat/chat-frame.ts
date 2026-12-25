import type { CSSProperties } from 'react';

/**
 * The chat fills the screen below the status bar and any banner. The bottom margin cancels the room
 * the shell keeps for the tab bar, which is hidden here.
 */
export const CHAT_FRAME_STYLE: CSSProperties = {
	height: 'calc(100dvh - env(safe-area-inset-top, 0px) - var(--banner-stack-height, 0px))',
	marginBottom: 'calc(-1 * (var(--app-nav-height, 5rem) + 0.5rem))',
};
