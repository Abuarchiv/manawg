/** Marks the bar with the input: ticked items land there. */
export const CART_ATTRIBUTE = 'data-shopping-cart';
/** Middle of the newest photo in the cart, from the bar's top left corner. */
const LANDING = { x: 30, y: 28 };

/** Width of the picture itself, without the room around it for a shadow (`thing-shadow`). */
const pictureWidth = (photo: Element) => Number.parseFloat(getComputedStyle(photo).width);

/** Lets a copy of the photo fly over everything else. Decoration only. */
function fly(
	photo: Element,
	keyframes: (middle: { x: number; y: number; width: number }) => Keyframe[],
	duration: number,
): Promise<unknown> {
	const from = photo.getBoundingClientRect();
	const copy = photo.cloneNode(true) as HTMLElement;
	copy.style.cssText += `;position:fixed;left:${from.left}px;top:${from.top}px;margin:0;z-index:60`;
	document.body.append(copy);
	const middle = {
		x: from.left + from.width / 2,
		y: from.top + from.height / 2,
		width: pictureWidth(photo),
	};
	return copy
		.animate(keyframes(middle), { duration, fill: 'forwards' })
		.finished.finally(() => copy.remove());
}

const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** The photo of a ticked item jumps from its row into the cart. */
export function dropIntoCart(photo: Element | null | undefined): void {
	const cart = document.querySelector(`[${CART_ATTRIBUTE}]`);
	if (!photo || !cart || reducedMotion()) return;
	const to = cart.getBoundingClientRect();
	void fly(
		photo,
		(from) => {
			const x = to.left + LANDING.x - from.x;
			const y = to.top + LANDING.y - from.y;
			return [
				{ transform: 'none', easing: 'cubic-bezier(0.2, 0.7, 0.4, 1)' },
				{
					transform: `translate(${x * 0.2}px, ${Math.min(y * 0.1, 0) - 36}px) scale(1.25) rotate(-8deg)`,
					easing: 'cubic-bezier(0.5, 0, 0.8, 0.6)',
					offset: 0.4,
				},
				{ transform: `translate(${x}px, ${y}px) scale(0.75)` },
			];
		},
		420,
	);
}
