import type { Story } from '@/composition/stories';

const LEAD_DAYS = 3;
/** Posts that wait for somebody; the rest only tells. */
const ASKS: ReadonlySet<string | undefined> = new Set(['problem', 'question', 'request']);

/**
 * The entry that opens the start page: a recent post of someone else, one that asks for something
 * before one that only tells, then anything someone else did, then the newest entry at all.
 * `told` comes newest first.
 */
export function pickLead(
	told: readonly Story[],
	currentMemberId: string,
	now: number,
): Story | undefined {
	const others = told.filter((story) => story.memberId !== currentMemberId);
	const posts = others.filter(
		(story) =>
			story.kind === 'announcement' && Date.parse(story.timestamp) >= now - LEAD_DAYS * 86_400_000,
	);
	return posts.find((story) => ASKS.has(story.postKind)) ?? posts[0] ?? others[0] ?? told[0];
}
