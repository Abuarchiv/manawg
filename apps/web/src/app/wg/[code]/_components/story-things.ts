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

export const longestWord = (text: string) =>
	Math.max(...text.split(/[\s-]+/).map((word) => word.length), 4);

/** The colour of the area it comes from, the same by day and by night. */
const POSTERS = {
	chore: ['#b8e986', '#17181a'],
	expense: ['#ffd32b', '#17181a'],
	shopping: ['#ff8a3d', '#17181a'],
	announcement: ['#eceae5', '#17181a'],
} as const;

export function posterStyle(kind: Story['kind']): CSSProperties {
	const [backgroundColor, color] = POSTERS[kind];
	return { backgroundColor, color };
}
