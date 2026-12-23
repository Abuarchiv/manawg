import type { CSSProperties } from 'react';
import { memberTint } from '@/components/wg/MemberAvatar';

/** The avatar colours of a person as variables; `.person` in chat.module.css derives the rest. */
export function personStyle(name: string): CSSProperties {
	const { backgroundColor, color } = memberTint(name);
	return { '--member': backgroundColor, '--member-ink': color } as CSSProperties;
}
