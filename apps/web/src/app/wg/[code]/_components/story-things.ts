import type { CSSProperties } from 'react';
import { memberTint } from '@/components/wg/MemberAvatar';
import type { Story } from '@/composition/stories';
import type { Locale } from '@/shared/i18n/locale';
import { choreThing, expenseThing, groceryThing, type Thing, thingUrl } from '@/shared/things';
import { postThing } from '@/shared/things/post-thing';

const MATCH = {
	chore: choreThing,
	expense: expenseThing,
	shopping: groceryThing,
	announcement: postThing,
} as const;

/** The photos that tell a story; a post without a matching object has none. */
export function storyThings(
	{ kind, subjects }: Pick<Story, 'kind' | 'subjects'>,
	ui: Locale,
): Thing[] {
	const things = new Set<Thing>();
	for (const subject of subjects) {
		const thing = MATCH[kind](subject, ui);
		if (thing) things.add(thing);
	}
	if (things.size === 0 && kind === 'shopping') things.add('tote');
	return [...things];
}

/** A story shows no more than these; a longer shopping trip is told by its first things. */
export const THINGS_SHOWN = 5;

/** Loads and decodes the photos of a story, so that none builds up in front of the reader. */
export async function decodePhotos(story: Story, ui: Locale): Promise<void> {
	await Promise.allSettled(
		storyThings(story, ui)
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

/** The colour of the person it is about, the same by day and by night. */
export const posterStyle = (name: string): CSSProperties => ({
	...memberTint(name),
	color: '#17181a',
});
