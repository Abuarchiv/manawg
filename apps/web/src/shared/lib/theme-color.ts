/** What the browser's own bar shows until the page takes over, equal to --stage-top in globals.css. */
export const STAGE_COLOR = { light: '#ffd32b', dark: '#3b3110' } as const;

/**
 * Keeps that bar (Android, installed windows, iOS before version 26) in the colour of the page's
 * top edge: the stage as long as one is up there, otherwise the page's ground. iOS 26 and later
 * ignore theme-color and read the page itself, see StageEdge.
 */
export function syncThemeColor(): void {
	const name = document.querySelector('.stage-edge:not([hidden])') ? '--stage-top' : '--background';
	const color = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
	for (const meta of document.head.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')) {
		if (meta.content !== color) meta.content = color;
	}
}
