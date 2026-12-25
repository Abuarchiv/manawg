'use client';

import { useLayoutEffect, useRef } from 'react';

const MOVE: KeyframeAnimationOptions = {
	duration: 420,
	easing: 'cubic-bezier(0.25, 1, 0.4, 1)',
};
/** A page that follows later than this was not opened from the last one. */
const FOLLOWS_WITHIN_MS = 500;
/** How far the sheet lies over the stage (`margin-top` of .stage-sheet). */
const OVERLAP = 32;

/** Middle of the lower edge and height of a photo, and where the coloured ground below it ends. */
interface Place {
	x: number;
	y: number;
	height: number;
	ground: number;
}

/** What stood where when the last page left. */
let left: { at: number; sheet: number; photos: Map<string, Place> } | null = null;

const photosIn = (root: ParentNode) => [...root.querySelectorAll<HTMLElement>('[data-flies]')];

function placeOf(photo: HTMLElement): Place {
	const { left: x, width, bottom, height } = photo.getBoundingClientRect();
	const ground = photo.closest('a, .stage')?.getBoundingClientRect().bottom ?? bottom;
	return { x: x + width / 2, y: bottom, height, ground };
}

function movePhoto(photo: HTMLElement, x: number, y: number, scale: number): void {
	photo.firstElementChild?.animate(
		{ transform: [`translate(${x}px, ${y}px) scale(${scale})`, 'none'] },
		MOVE,
	);
}

/** Lets the sheet come from `distance` below its place; the stage reaches down to it meanwhile. */
function moveSheet(stage: HTMLElement, sheet: HTMLElement, distance: number): void {
	if (Math.abs(distance) < 2) return;
	sheet.animate({ translate: [`0 ${distance}px`, '0 0'] }, MOVE);
	if (distance > 0) {
		stage.animate({ bottom: [`${-distance}px`, '0px'] }, { ...MOVE, pseudoElement: '::before' });
	}
}

/**
 * Ties the pages outside a flat together: a photo both pages show travels to its new place, the
 * sheet slides from where it was, and both follow when a form grows or shrinks. Lies in the stage.
 */
export function StageMotion() {
	const marker = useRef<HTMLSpanElement>(null);
	useLayoutEffect(() => {
		const stage = marker.current?.closest<HTMLElement>('.stage');
		const main = stage?.closest('main');
		const sheet = main?.querySelector<HTMLElement>('.stage-sheet');
		if (!stage || !main || !sheet) return;
		const calm = window.matchMedia('(prefers-reduced-motion: reduce)');

		if (left && performance.now() - left.at < FOLLOWS_WITHIN_MS && !calm.matches) {
			// A new page starts at the top; the scroll position is only reset after this effect.
			const scrolled = window.scrollY;
			let from = left.sheet;
			for (const photo of photosIn(stage)) {
				const old = left.photos.get(photo.dataset.flies ?? '');
				if (!old) continue;
				const now = placeOf(photo);
				movePhoto(photo, old.x - now.x, old.y - now.y - scrolled, old.height / now.height);
				for (const image of photo.querySelectorAll('img')) image.style.animation = 'none';
				from = old.ground - OVERLAP;
			}
			const top = sheet.getBoundingClientRect().top + scrolled;
			if (from > 0 && from < window.innerHeight) moveSheet(stage, sheet, from - top);
			for (const part of [...sheet.children, ...stage.querySelectorAll('h1, h1 ~ p')]) {
				part.animate({ opacity: [0, 1] }, { duration: 260, delay: 60, fill: 'backwards' });
			}
		}
		left = null;

		let height = stage.offsetHeight;
		let photos = new Map(photosIn(stage).map((photo) => [photo, photo.offsetHeight]));
		let view = `${window.innerWidth} ${window.innerHeight}`;
		const observer = new ResizeObserver(() => {
			const before = { height, photos, view };
			height = stage.offsetHeight;
			photos = new Map(photosIn(stage).map((photo) => [photo, photo.offsetHeight]));
			view = `${window.innerWidth} ${window.innerHeight}`;
			const distance = before.height - height;
			// Turning the phone or a bar of the browser moving is not a change of the page.
			if (calm.matches || before.view !== view || distance === 0) return;
			moveSheet(stage, sheet, distance);
			for (const [photo, now] of photos) {
				const old = before.photos.get(photo);
				if (old && now) movePhoto(photo, 0, distance, old / now);
			}
		});
		observer.observe(stage);
		return () => {
			observer.disconnect();
			left = {
				at: performance.now(),
				sheet: sheet.getBoundingClientRect().top,
				photos: new Map(photosIn(main).map((photo) => [photo.dataset.flies ?? '', placeOf(photo)])),
			};
		};
	}, []);
	return <span ref={marker} hidden />;
}
