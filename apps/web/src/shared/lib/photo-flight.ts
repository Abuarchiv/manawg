const FLIGHT_MS = 360;

/** Where the picture itself is: an image with a shadow has padding that makes room for it. */
function pictureRect(image: HTMLElement): DOMRect {
	const pad = Number.parseFloat(getComputedStyle(image).paddingLeft);
	const box = image.getBoundingClientRect();
	return new DOMRect(box.left + pad, box.top + pad, box.width - 2 * pad, box.height - 2 * pad);
}

/**
 * Lets the photo of a tapped row grow into the hero of its sheet. A copy flies on top of
 * everything, because the sheet clips its content and is still sliding in; `frame` is what crops
 * the hero once it rests, if anything does. Returns the cleanup.
 */
export function flyPhoto(
	from: HTMLElement | null | undefined,
	hero: HTMLElement | null | undefined,
	frame?: HTMLElement | null,
): (() => void) | undefined {
	const popup = hero?.closest<HTMLElement>('[data-slot="drawer-popup"]');
	// A large text size hides some photos: nothing to take off from, or nowhere to land.
	if (!from?.offsetWidth || !hero?.offsetWidth || !popup) return;
	if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
	const start = pictureRect(from);
	const rest = pictureRect(hero);
	// offsetTop knows nothing of the slide, so this is where the hero comes to rest.
	const top = rest.top - popup.getBoundingClientRect().top + popup.offsetTop;
	const copy = hero.cloneNode() as HTMLElement;
	copy.removeAttribute('class');
	copy.style.cssText = `position:fixed;z-index:60;pointer-events:none;object-fit:contain;transform-origin:0 0;left:${rest.left}px;top:${top}px;width:${rest.width}px;height:${rest.height}px`;
	hero.style.visibility = 'hidden';
	document.body.append(copy);
	const edge = frame?.getBoundingClientRect() ?? rest;
	const cut = (side: number) => `${Math.max(0, side)}px`;
	const flight = copy.animate(
		{
			transform: [
				`translate(${start.left - rest.left}px, ${start.top - top}px) scale(${start.width / rest.width})`,
				'none',
			],
			clipPath: [
				'inset(0px)',
				`inset(${cut(edge.top - rest.top)} ${cut(rest.right - edge.right)} ${cut(rest.bottom - edge.bottom)} ${cut(edge.left - rest.left)})`,
			],
		},
		{ duration: FLIGHT_MS, easing: 'cubic-bezier(0.22, 1.1, 0.36, 1)' },
	);
	const land = () => {
		flight.cancel();
		hero.style.visibility = '';
		copy.remove();
	};
	flight.onfinish = land;
	return land;
}
