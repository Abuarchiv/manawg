import type { CSSProperties } from 'react';
import type { Story } from '@/composition/stories';
import { choreThing, expenseThing, groceryThing, type Thing, thingUrl } from '@/shared/things';
import { postThing } from '@/shared/things/post-thing';

const MATCH = {
	chore: choreThing,
	expense: expenseThing,
	shopping: groceryThing,
	announcement: postThing,
} as const;

/** The photos that tell a story; a post without a matching object has none. */
export function storyThings({ kind, subjects }: Pick<Story, 'kind' | 'subjects'>): Thing[] {
	const things = new Set<Thing>();
	for (const subject of subjects) {
		const thing = MATCH[kind](subject);
		if (thing) things.add(thing);
	}
	if (things.size === 0 && kind === 'shopping') things.add('tote');
	return [...things];
}

/** A story shows no more than these; a longer shopping trip is told by its first things. */
export const THINGS_SHOWN = 5;

/** Loads and decodes the photos of a story, so that none builds up in front of the reader. */
export async function decodePhotos(story: Story): Promise<void> {
	await Promise.allSettled(
		storyThings(story)
			.slice(0, THINGS_SHOWN)
			.map((thing) => {
				const image = new Image();
				image.src = thingUrl(thing, Number.POSITIVE_INFINITY);
				return image.decode();
			}),
	);
}

/** Letters on a slip of paper: the longer the text, the smaller, but always readable. */
const NOTE_SIZES: ReadonlyArray<readonly [upTo: number, rem: number, cqw: number, cqh: number]> = [
	[32, 3, 12, 11],
	[60, 2.5, 10, 8.5],
	[90, 2, 8.2, 7],
	[140, 1.625, 6.4, 5.5],
	[Number.POSITIVE_INFINITY, 1.375, 5.6, 4.4],
];

export const longestWord = (text: string) =>
	Math.max(...text.split(/[\s-]+/).map((word) => word.length), 4);

/** Sized by the room of a story, or a step smaller for the feed, where a post is as tall as it needs. */
export function noteSize(text: string, inFeed = false): CSSProperties {
	const [, rem, width, height] = NOTE_SIZES.find(([upTo]) => text.length <= upTo) ?? [
		0, 1.375, 5.6, 4.4,
	];
	const wide = Math.min(width, Math.round(140 / longestWord(text)));
	return {
		fontSize: inFeed
			? // Enlarged text stops growing where the words would no longer fit on the slip.
				`max(min(1.125rem, 9cqw), min(${rem * 0.72}rem, ${wide * 0.9}cqw))`
			: `max(1.125rem, min(${rem}rem, ${wide}cqw, ${height}cqh))`,
	};
}

/** Each kind has its own loud ground, the same by day and by night. */
const POSTERS = {
	chore: ['#c6efa6', '#123d22'],
	expense: ['#ffd32b', '#17181a'],
	shopping: ['#d03800', '#fff6dc'],
	announcement: ['#ffb3c9', '#3d0a20'],
} as const;

export function posterStyle(kind: Story['kind']): CSSProperties {
	const [backgroundColor, color] = POSTERS[kind];
	return { backgroundColor, color };
}
