import type { CSSProperties } from 'react';
import type { Story } from '@/composition/stories';
import { choreThing, expenseThing, groceryThing, type Thing } from '@/shared/things';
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
