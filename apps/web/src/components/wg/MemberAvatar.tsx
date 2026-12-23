import type { CSSProperties } from 'react';
import { initials } from '@/shared/lib/initials';

export { initials };

interface MemberAvatarProps {
	name: string;
	size?: number;
	className?: string;
}

const DEFAULT_SIZE = 28;
const HIDE_INITIALS_BELOW = 18;
// A colour per person is what lets flatmates tell each other apart at a glance in chat,
// noticeboard and balances. Keyed on the name so every avatar of a person matches.
const GROUNDS = [
	'#ffb0c4',
	'#ff9486',
	'#9bd0ff',
	'#b4e58a',
	'#cbbaff',
	'#ffb27a',
	'#8be0d0',
	'#e6c9a4',
] as const;

function hashCode(s: string): number {
	let h = 0;
	for (let i = 0; i < s.length; i++) {
		h = (h << 5) - h + s.charCodeAt(i);
		h |= 0;
	}
	return Math.abs(h);
}

// Runs in the frame around every page, where a broken name must not take the whole flat down.
const personKey = (name: string) => hashCode(String(name).trim().toLocaleLowerCase('de-DE'));

/**
 * CSS variables that give everybody in a flat a colour of their own. In the order they joined, so
 * a new flatmate never changes the colour of the others.
 */
export function memberColors(names: readonly string[]): Record<`--person-${string}`, string> {
	const colors: Record<`--person-${string}`, string> = {};
	const free = new Set<number>(GROUNDS.keys());
	for (const key of new Set(names.map(personKey))) {
		if (free.size === 0) for (const index of GROUNDS.keys()) free.add(index);
		let index = key % GROUNDS.length;
		while (!free.has(index)) index = (index + 1) % GROUNDS.length;
		free.delete(index);
		colors[`--person-${key}`] = GROUNDS[index] as string;
	}
	return colors;
}

/** Bright ground and dark letter for a member, the same in light and dark. */
export function memberTint(name: string): CSSProperties {
	const key = personKey(name);
	const ground = `var(--person-${key}, ${GROUNDS[key % GROUNDS.length]})`;
	return { backgroundColor: ground, color: `oklch(from ${ground} 0.34 0.09 h)` };
}

/** The colour of a member as the set of a large picture, see `.studio` in globals.css. */
export function memberGround(name: string): CSSProperties {
	const key = personKey(name);
	return {
		'--ground': `var(--person-${key}, ${GROUNDS[key % GROUNDS.length]})`,
	} as CSSProperties;
}

/** The same for something nobody has yet. */
export const NOBODY_GROUND = { '--ground': 'var(--post-neutral)' } as CSSProperties;

export function MemberAvatar({ name, size = DEFAULT_SIZE, className = '' }: MemberAvatarProps) {
	const showInitials = size >= HIDE_INITIALS_BELOW;
	const fontSize = Math.max(11, Math.round(size * 0.42));

	return (
		<span
			aria-hidden
			className={`inline-flex shrink-0 items-center justify-center rounded-full font-semibold ${className}`}
			style={{
				...memberTint(name),
				width: size,
				height: size,
				fontSize,
			}}
		>
			{showInitials ? initials(name, 1) : null}
		</span>
	);
}
