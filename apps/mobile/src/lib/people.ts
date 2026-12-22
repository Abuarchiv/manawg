import { useMembers } from '~/lib/queries';

/** White text and icons reach at least 4.5:1 on each; yellow is left out because it is the accent. */
const COLORS = [
	'#d13a26',
	'#b85300',
	'#646f00',
	'#1c7f3c',
	'#2464d4',
	'#6a50d8',
	'#bd3480',
	'#007a76',
] as const;

/** Shares no factor with the number of colours, so the steps reach every one. */
const HUE_STEP = 3;

/** For chores without an assignee and entries of deleted accounts. */
const NOBODY = '#74747e';

/** Lighter versions of the same colours, in the same order, for thin lines on dark surfaces. */
const DARK_STROKES = [
	'#f07563',
	'#ec8a3c',
	'#a9b53a',
	'#4fbd72',
	'#6b9cf5',
	'#9b8bf2',
	'#ea74b4',
	'#35b8b3',
];

export function strokeColor(color: string, scheme: 'light' | 'dark'): string {
	const index = (COLORS as readonly string[]).indexOf(color);
	return (scheme === 'dark' && DARK_STROKES[index]) || color;
}

export type Person = { id: string; name: string; color: string; active: boolean };

function hashCode(text: string): number {
	let hash = 0;
	for (const char of text) hash = (hash * 31 + (char.codePointAt(0) ?? 0)) | 0;
	return Math.abs(hash);
}

/**
 * Gives everyone in the flat a colour from their name. If someone who
 * joined earlier has it, they get the next free one a few hues away, so up to eight flatmates stay
 * apart, everyone's phone shows the same colours, and a newcomer changes nobody else's.
 */
function assignColors(members: { id: string; name: string; active: boolean }[]): Person[] {
	const taken = new Set<string>();
	// The API lists members in the order they joined.
	return members.map(({ id, name, active }) => {
		const start = hashCode(name.trim().toLowerCase());
		let color: string = COLORS[start % COLORS.length] as string;
		for (let step = 0; step < COLORS.length; step++) {
			const candidate = COLORS[(start + step * HUE_STEP) % COLORS.length] as string;
			if (!taken.has(candidate)) {
				color = candidate;
				break;
			}
		}
		taken.add(color);
		return { id, name, color, active };
	});
}

export function usePeople() {
	const people = assignColors(useMembers().data?.members ?? []);
	return {
		people,
		find: (id: string | null | undefined) => people.find((person) => person.id === id),
		colorOf: (id: string | null | undefined) =>
			people.find((person) => person.id === id)?.color ?? NOBODY,
	};
}

/** First letters of the first and last word. Hermes has no `Intl.Segmenter`, so by code point. */
export function initials(name: string): string {
	const words = name
		.trim()
		.split(/[\s-]+/)
		.filter(Boolean);
	const letters = [words[0] ?? '', ...(words.length > 1 ? words.slice(-1) : [])].map(
		(word) => Array.from(word)[0],
	);
	return letters.join('').toLocaleUpperCase('de-DE');
}
