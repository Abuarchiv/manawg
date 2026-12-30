/** What a tap unfolds may lie below the edge of its sheet: the sheet moves just far enough. */
export function bringIntoView(element: HTMLElement | null): void {
	const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
	element?.scrollIntoView({ block: 'nearest', behavior: calm ? 'auto' : 'smooth' });
}
