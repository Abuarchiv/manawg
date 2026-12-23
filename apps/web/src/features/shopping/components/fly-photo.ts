/** Marks the bar with the input: ticked items land there. */
export const CART_ATTRIBUTE = 'data-shopping-cart';
/** Marks the number of open items. */
export const COUNT_ATTRIBUTE = 'data-shopping-count';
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

/** Where an element stands once its entrance animation has run. */
function restingPlace(element: HTMLElement): DOMRect {
	const parent = element.offsetParent?.getBoundingClientRect() ?? new DOMRect();
	return new DOMRect(
		parent.x + element.offsetLeft,
		parent.y + element.offsetTop,
		element.offsetWidth,
		element.offsetHeight,
	);
}

/**
 * The photo of a tapped suggestion jumps up to its seat on the table, or into the number of open
 * items when the table is full. Call it once the list shows the new item.
 */
export function landOnTable(photo: Element | null | undefined, thing: string | undefined): void {
	const seat = thing && document.querySelector<HTMLElement>(`[data-stage] [data-thing="${thing}"]`);
	const target = seat || document.querySelector<HTMLElement>(`[${COUNT_ATTRIBUTE}]`);
	if (!photo || !target || reducedMotion()) return;
	const to = seat ? restingPlace(seat) : target.getBoundingClientRect();
	if (seat) seat.style.visibility = 'hidden';
	void fly(
		photo,
		(from) => {
			const x = to.left + to.width / 2 - from.x;
			const y = to.top + to.height / 2 - from.y;
			const size = seat ? pictureWidth(seat) / from.width : 0.3;
			return [
				{ transform: 'none', opacity: 1, easing: 'cubic-bezier(0.2, 0.7, 0.4, 1)' },
				{
					transform: `translate(${x * 0.45}px, ${y * 0.75 - 30}px) scale(${(1 + size) / 2}) rotate(-6deg)`,
					opacity: 1,
					easing: 'cubic-bezier(0.5, 0, 0.8, 0.6)',
					offset: 0.6,
				},
				{ transform: `translate(${x}px, ${y}px) scale(${size})`, opacity: seat ? 1 : 0 },
			];
		},
		460,
	).finally(() => {
		if (seat) seat.style.visibility = '';
	});
}
