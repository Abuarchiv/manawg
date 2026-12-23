import type { CSSProperties, SyntheticEvent } from 'react';
import { fitThing, type Thing } from '@/shared/things';

/** One pixel of the photo: a little less on a narrow ground, which has to be a size container. */
const UNIT = 'min(1px, (100cqi - 70px) / 280)';
const units = (value: number) => `calc(${Math.round(value)} * ${UNIT})`;

/**
 * Letting every photo run out on the right leaves nothing of a vacuum cleaner and half of a
 * bottle. So the shape decides: sticks lean across, tall things stand upright, and the others lose
 * less than a quarter of their width.
 */
function shape(thing: Thing, box: number) {
	const { width, height } = fitThing(thing, box);
	const ratio = width / height;
	const kind = ratio < 0.36 ? 'stick' : ratio < 0.6 ? 'tall' : ratio > 1.6 ? 'flat' : 'round';
	return { width, height, kind, size: { width: units(width), height: units(height) } } as const;
}

export const POSTER_BOX = 164;

/** On a poster: the photo stands on the lower edge, beside the words. `--tilt` is its final angle. */
export function posterPhoto(thing: Thing): CSSProperties {
	const { width, height, kind, size } = shape(thing, POSTER_BOX);
	if (kind === 'stick') {
		const lean = { '--tilt': '-24deg', right: units(POSTER_BOX * 0.26), top: '-0.5rem' };
		return { ...size, ...lean } as CSSProperties;
	}
	if (kind === 'tall') {
		const upright = { '--tilt': '9deg', right: '1rem', bottom: units(height * -0.16) };
		return { ...size, ...upright } as CSSProperties;
	}
	// Wider than the room beside the words, so it lies above them.
	if (kind === 'flat') return { ...size, right: units(width * -0.2), top: '1.25rem' };
	return { ...size, right: units(width * -0.22), bottom: units(height * -0.07) };
}

/** In the head of the form: below the digits, which end at `top`, and cropped by the white sheet. */
export function headPhoto(thing: Thing, box: number, top: string): CSSProperties {
	const { width, height, kind, size } = shape(thing, box);
	const paper = '(100% - 1.75rem)';
	if (kind === 'stick') {
		return {
			...size,
			right: units(box * 0.3),
			top: `calc((${paper} + ${top}) / 2 + 1.1rem - ${units(height / 2)})`,
			rotate: '-58deg',
		};
	}
	// A little smaller, so that more than its neck is seen.
	if (kind === 'tall') {
		const { size: smaller } = shape(thing, box * 0.88);
		return { ...smaller, right: '0.875rem', top, rotate: '10deg' };
	}
	return {
		...size,
		right: units(width * -0.22),
		top: `max(${top}, ${paper} - ${units(height * 0.9)})`,
	};
}

/**
 * Offline, a photo that was never loaded leaves its place empty instead of a broken picture. Without
 * a box it does not take off for the flight into the sheet either.
 */
export function hideBrokenPhoto({ target }: SyntheticEvent): void {
	if (target instanceof HTMLImageElement) target.style.display = 'none';
}
