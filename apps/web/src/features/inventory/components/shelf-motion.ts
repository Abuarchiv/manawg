import { useLayoutEffect, useRef } from 'react';

/** The button for restocking; it stands above the shelf, or above the first rows without one. */
export const QUICK_RESTOCK_ID = 'inventory-quick-restock';

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const placeOf = (id: string) => document.getElementById(`inventory-${id}`);
/** Place, stepper and list mark of a supply. */
const entryOf = (id: string) => placeOf(id)?.closest('li');

/** The photo a supply is recognised by, on the shelf or in its row. */
export const photoOf = (id: string) => placeOf(id)?.querySelector('img');

/** The part of the screen that neither the header nor the tab bar covers. */
function inView({ top, bottom }: DOMRect): boolean {
	const header = document.querySelector('.app-header')?.getBoundingClientRect().bottom ?? 0;
	const bar = document.querySelector('.tab-capsule')?.getBoundingClientRect().top;
	return top >= header - 1 && bottom <= (bar ?? window.innerHeight) + 1;
}

/** A copy of the photo travels from where it was to where it stands now. */
function travel(photo: HTMLElement, start: DOMRect): void {
	const end = photo.getBoundingClientRect();
	if (!start.height || !end.height || reducedMotion()) return;
	const copy = photo.cloneNode() as HTMLElement;
	copy.removeAttribute('class');
	copy.style.cssText = `position:fixed;z-index:30;pointer-events:none;transform-origin:0 0;left:${end.left}px;top:${end.top}px;width:${end.width}px;height:${end.height}px`;
	document.body.append(copy);
	photo.style.visibility = 'hidden';
	copy.animate(
		{
			transform: [
				`translate(${start.left - end.left}px, ${start.top - end.top}px) scale(${start.width / end.width})`,
				'none',
			],
		},
		{ duration: 480, easing: 'cubic-bezier(0.22, 1.1, 0.36, 1)' },
	).onfinish = () => {
		photo.style.visibility = '';
		copy.remove();
	};
}

/**
 * Moves supplies between the shelf and the rows: `commit` renders the new order, then their photos
 * travel to the new places while everything else stays where it was under the thumb. Returns the
 * ids whose new place is outside the screen.
 */
export function moveSupplies(ids: readonly string[], commit: () => void): string[] {
	const starts = new Map(ids.map((id) => [id, photoOf(id)?.getBoundingClientRect()]));
	const moving = new Set(ids.map((id) => `inventory-${id}`));
	const anchor = [...document.querySelectorAll<HTMLElement>('[data-inventory-item]')].find(
		(place) => !moving.has(place.id) && inView(place.getBoundingClientRect()),
	);
	const anchorTop = anchor?.getBoundingClientRect().top;
	const focused = document.activeElement;
	const holder = ids.find((id) => entryOf(id)?.contains(focused));
	commit();
	// The entry is a new element in its new place: focus returns to the same button.
	if (holder && focused) {
		const same = [...(entryOf(holder)?.querySelectorAll('button') ?? [])].find(
			(button) => button.ariaLabel === focused.ariaLabel,
		);
		(same ?? placeOf(holder))?.focus({ preventScroll: true });
	} else if (focused && !focused.isConnected) {
		// The last scarce supply takes the shelf with it, and the button above the shelf too.
		const next = document.getElementById(QUICK_RESTOCK_ID) ?? document.querySelector('h1');
		next?.focus({ preventScroll: true });
	}
	// At the top of the page people look at the shelf itself, which may well open or close.
	if (anchor?.isConnected && anchorTop !== undefined && window.scrollY > 0) {
		const { scrollHeight, clientHeight } = document.documentElement;
		// WebKit scrolls past the end of a page that has just become shorter.
		const left = scrollHeight - clientHeight - window.scrollY;
		const top = Math.min(anchor.getBoundingClientRect().top - anchorTop, left);
		window.scrollBy({ top, behavior: 'instant' });
	}
	return ids.filter((id) => {
		const place = placeOf(id);
		const photo = photoOf(id);
		if (!place || !photo) return false;
		const shelf = place.closest<HTMLElement>('[data-shelf]');
		const entry = entryOf(id);
		if (shelf && entry) shelf.scrollLeft = entry.offsetLeft - shelf.offsetLeft;
		const start = starts.get(id);
		if (start) travel(photo, start);
		return !inView(place.getBoundingClientRect());
	});
}

/** The thing jumps once in its place: the tap has arrived. */
export function hop(photo: Element | null | undefined): void {
	if (reducedMotion()) return;
	photo?.animate(
		[{ translate: '0 0' }, { translate: '0 -0.75rem', offset: 0.35 }, { translate: '0 0' }],
		{ duration: 320, easing: 'cubic-bezier(0.3, 0.7, 0.3, 1)' },
	);
}

/** Rolls an amount when it changes: from below when it grew, from above when it shrank. */
export function useRoll<T extends HTMLElement>(amount: number) {
	const ref = useRef<T>(null);
	const shown = useRef(amount);
	useLayoutEffect(() => {
		if (amount === shown.current) return;
		const grew = amount > shown.current;
		shown.current = amount;
		if (reducedMotion()) return;
		ref.current?.animate(
			[
				{ opacity: 0, translate: `0 ${grew ? '' : '-'}0.75rem` },
				{ opacity: 1, translate: '0 0' },
			],
			{ duration: 200, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
		);
	}, [amount]);
	return ref;
}
