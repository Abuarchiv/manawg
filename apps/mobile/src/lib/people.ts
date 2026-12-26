import { memberFace, personKey } from '@/shared/lib/member-color';
import { useMembers } from '~/lib/queries';

export type Person = {
	id: string;
	name: string;
	/** Bright ground of the person's face and panel. */
	color: string;
	/** Letters on that ground. */
	letter: string;
	active: boolean;
};

/** Same colours as the web app: in the order they joined, so a newcomer changes nobody else's. */
function assign(members: { id: string; name: string; active: boolean }[]): Person[] {
	const order = members.map((member) => member.name);
	return members.map(({ id, name, active }) => {
		const { ground, ink } = memberFace(name, order);
		return { id, name, color: ground, letter: ink, active };
	});
}

export function usePeople() {
	const people = assign(useMembers().data?.members ?? []);
	const find = (id: string | null | undefined) => people.find((person) => person.id === id);
	return { people, find, colorOf: (id: string | null | undefined) => find(id)?.color };
}

/** Ground of a face by name; a person who left the flat keeps the colour their name gives. */
export function useGround(name: string): { color: string; letter: string } {
	const { people } = usePeople();
	const key = personKey(name);
	const person = people.find((entry) => personKey(entry.name) === key);
	if (person) return person;
	const { ground, ink } = memberFace(name);
	return { color: ground, letter: ink };
}

/**
 * Two letters, as in `shared/lib/initials.ts`: first and last word give a capital each, a single
 * name keeps its second letter. Hermes has no `Intl.Segmenter`, so by code point.
 */
export function initials(name: string): string {
	const words = name
		.trim()
		.split(/[\s-]+/)
		.filter(Boolean);
	const [first = '', ...rest] = words;
	if (!first) return '?';
	const [capital = '', second = ''] = Array.from(first);
	const upper = capital.toLocaleUpperCase('de-DE');
	if (rest.length === 0) return upper + second;
	return upper + (Array.from(rest[rest.length - 1] ?? '')[0] ?? '').toLocaleUpperCase('de-DE');
}
