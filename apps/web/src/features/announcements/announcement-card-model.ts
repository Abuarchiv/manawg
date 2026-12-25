import type {
	Announcement,
	AnnouncementKind,
	ReactionKey,
} from '@/features/announcements/components/announcement-types';
import type { Locale } from '@/shared/i18n/locale';
import type { Thing } from '@/shared/things';
import { postThing } from '@/shared/things/post-thing';

// What a noticeboard card shows, derived from the post; the components only render it.

/** The reactions in display order. */
const REACTIONS: readonly ReactionKey[] = ['seen', 'take', 'ok'];

/** The reaction each kind of post asks for; it is always shown on the card. */
const PRIMARY_REACTION: Record<AnnouncementKind, ReactionKey> = {
	info: 'seen',
	question: 'seen',
	problem: 'take',
	request: 'take',
	decision: 'ok',
};

/** The photo beside a post: what it is about, unless it brings a picture of its own. */
export function boardThing(
	post: Pick<Announcement, 'kind' | 'imageUrl'>,
	text: string,
	ui: Locale,
): Thing | undefined {
	if (post.imageUrl) return undefined;
	const thing = postThing(text, ui);
	// The rubber duck stands for a shower that gets cleaned, not for one that is broken.
	return thing === 'duck' && post.kind === 'problem' ? 'wrench' : thing;
}

/** Long posts start collapsed to four lines. */
export function isLongAnnouncementBody(text: string): boolean {
	return text.length > 300 || text.split('\n').length > 6;
}

/**
 * The reactions with a place on the card: the one its kind asks for, every one in use, and those
 * touched by the viewer in this session (so none jumps away right after being toggled off).
 */
export function pickReactionOptions(
	announcement: Pick<Announcement, 'kind' | 'myReactions' | 'reactionCounts'>,
	touched: readonly ReactionKey[],
): ReactionKey[] {
	return REACTIONS.filter(
		(key) =>
			key === PRIMARY_REACTION[announcement.kind] ||
			announcement.myReactions.includes(key) ||
			touched.includes(key) ||
			(announcement.reactionCounts[key] ?? 0) > 0,
	);
}
