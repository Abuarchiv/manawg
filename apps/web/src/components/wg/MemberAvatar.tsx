import type { CSSProperties } from 'react';
import { initials } from '@/shared/lib/initials';
import { GROUNDS, memberColors, personKey } from '@/shared/lib/member-color';

export { initials, memberColors };

interface MemberAvatarProps {
	name: string;
	size?: number;
	className?: string;
}

const DEFAULT_SIZE = 28;
const HIDE_INITIALS_BELOW = 18;

/** Bright ground and dark letter for a member, the same in light and dark. */
export function memberTint(name: string): CSSProperties {
	const key = personKey(name);
	const ground = `var(--person-${key}, ${GROUNDS[key % GROUNDS.length]})`;
	return { backgroundColor: ground, color: `oklch(from ${ground} 0.25 0.07 h)` };
}

export function MemberAvatar({ name, size = DEFAULT_SIZE, className = '' }: MemberAvatarProps) {
	const showInitials = size >= HIDE_INITIALS_BELOW;

	return (
		<span
			aria-hidden
			data-face
			className={`inline-flex shrink-0 items-center justify-center rounded-full font-cut ${className}`}
			style={{
				...memberTint(name),
				width: size,
				height: size,
				fontSize: Math.max(11, Math.round(size * 0.4)),
			}}
		>
			{showInitials ? initials(name) : null}
		</span>
	);
}
