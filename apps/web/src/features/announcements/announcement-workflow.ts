import { MS_PER_DAY } from '@/core/utils/time';
export const ANNOUNCEMENT_KINDS = ['info', 'question', 'problem', 'request', 'decision'] as const;
export const ANNOUNCEMENT_SOURCES = [
	'manual',
	'system',
	'chore_swap',
	'expense',
	'shopping',
] as const;
/**
 * Sources a member writes by hand. Rows with any other source are automatic notices that only
 * the export includes; the board and the activity page skip them.
 */
export const MEMBER_ANNOUNCEMENT_SOURCES: AnnouncementSource[] = ['manual', 'chore_swap'];
export const ANNOUNCEMENT_REACTIONS = ['seen', 'take', 'ok'] as const;

export type AnnouncementKind = (typeof ANNOUNCEMENT_KINDS)[number];
export type AnnouncementSource = (typeof ANNOUNCEMENT_SOURCES)[number];
export type AnnouncementReactionKey = (typeof ANNOUNCEMENT_REACTIONS)[number];
export type AnnouncementStatus = 'open' | 'resolved';
interface AnnouncementReactionInput {
	announcementId: string;
	memberId: string;
	reaction: string;
	/** When the reaction was set; lets a later reply lift an acknowledged post again. */
	createdAt?: Date | string;
}

interface AnnouncementReactionSummary {
	reactionCounts: Partial<Record<AnnouncementReactionKey, number>>;
	myReactions: AnnouncementReactionKey[];
	/** Newest of my 'seen'/'ok' reactions, ISO; null when unknown. */
	myAcknowledgedAt: string | null;
}

export function getAnnouncementHash(id: string): string {
	return `#announcement-${encodeURIComponent(id)}`;
}

function isAnnouncementReaction(value: string): value is AnnouncementReactionKey {
	return (ANNOUNCEMENT_REACTIONS as readonly string[]).includes(value);
}

export function summarizeAnnouncementReactions(
	reactions: readonly AnnouncementReactionInput[],
	currentMemberId: string | null,
): Map<string, AnnouncementReactionSummary> {
	const summary = new Map<string, AnnouncementReactionSummary>();

	for (const reaction of reactions) {
		if (!isAnnouncementReaction(reaction.reaction)) continue;

		const entry = summary.get(reaction.announcementId) ?? {
			reactionCounts: {},
			myReactions: [],
			myAcknowledgedAt: null,
		};
		entry.reactionCounts[reaction.reaction] = (entry.reactionCounts[reaction.reaction] ?? 0) + 1;
		if (currentMemberId && reaction.memberId === currentMemberId) {
			entry.myReactions.push(reaction.reaction);
			if (reaction.createdAt && (reaction.reaction === 'seen' || reaction.reaction === 'ok')) {
				const at = new Date(reaction.createdAt).toISOString();
				if (!entry.myAcknowledgedAt || at > entry.myAcknowledgedAt) entry.myAcknowledgedAt = at;
			}
		}
		summary.set(reaction.announcementId, entry);
	}

	return summary;
}

const ARCHIVE_AFTER_MS = 7 * MS_PER_DAY;

/**
 * Infos and decisions need no clarification; without a pin they move to the archive once the
 * viewer acknowledged them ("Gesehen"/"Passt") or after a week without reply.
 */
export function isAnnouncementArchived(
	item: {
		kind: string;
		status: string;
		pinnedAt: string | null;
		createdAt: string;
		comments?: readonly { createdAt: string }[];
		myReactions?: readonly string[];
		myAcknowledgedAt?: string | null;
	},
	now: number,
): boolean {
	if (item.status === 'resolved') return true;
	if (item.pinnedAt || (item.kind !== 'info' && item.kind !== 'decision')) return false;
	const lastActivity = Math.max(
		Date.parse(item.createdAt),
		...(item.comments ?? []).map((comment) => Date.parse(comment.createdAt)),
	);
	if (item.myReactions?.some((reaction) => reaction === 'seen' || reaction === 'ok')) {
		// A reply after the acknowledgement brings the post back up; without a timestamp it stays archived.
		const acknowledgedAt = item.myAcknowledgedAt ? Date.parse(item.myAcknowledgedAt) : Number.NaN;
		return Number.isNaN(acknowledgedAt) || lastActivity <= acknowledgedAt;
	}
	return now - lastActivity > ARCHIVE_AFTER_MS;
}

export function getMyOpenAnnouncements<
	T extends { status: string; myReactions: readonly string[] },
>(items: readonly T[]): T[] {
	return items.filter((item) => item.status !== 'resolved' && item.myReactions.includes('take'));
}

/** Board order of the server: pinned posts first (latest pin on top), then newest first. */
export function sortBoardAnnouncements<T extends { pinnedAt: string | null; createdAt: string }>(
	items: readonly T[],
): T[] {
	return items.toSorted((a, b) => {
		if (a.pinnedAt !== b.pinnedAt) {
			if (!a.pinnedAt) return 1;
			if (!b.pinnedAt) return -1;
			return Date.parse(b.pinnedAt) - Date.parse(a.pinnedAt);
		}
		return Date.parse(b.createdAt) - Date.parse(a.createdAt);
	});
}

/** New posts of others, which wait until the reader asks for them; the own ones never do. */
export function reconcilePendingAnnouncements<T extends { id: string; authorMemberId: string }>(
	currentItems: readonly { id: string }[],
	remoteItems: readonly T[],
	serverRevision: number,
	lastProcessedServerRevision: number,
	ownMemberId: string,
): { items: T[]; count: number; serverRevision: number } | null {
	if (serverRevision <= lastProcessedServerRevision) return null;
	const currentIds = new Set(currentItems.map((item) => item.id));
	const items =
		currentItems.length > 0
			? remoteItems.filter(
					(item) => item.authorMemberId !== ownMemberId && !currentIds.has(item.id),
				)
			: [];
	return {
		items,
		count: items.length,
		serverRevision,
	};
}

/**
 * Refresh already-visible announcements in place from a background poll, without inserting or
 * reordering rows (new posts stay gated behind the "new posts" button via
 * `reconcilePendingAnnouncements`), except for a post of one's own, which its author expects to see.
 * Posts missing from the server response are removed.
 */
export function mergeBackgroundAnnouncements<T extends { id: string; authorMemberId: string }>(
	currentItems: readonly T[],
	remoteItems: readonly T[],
	ownMemberId: string,
): T[] {
	const remoteById = new Map(remoteItems.map((item) => [item.id, item]));
	const shownIds = new Set(currentItems.map(({ id }) => id));
	return [
		...remoteItems.filter((item) => item.authorMemberId === ownMemberId && !shownIds.has(item.id)),
		...currentItems.flatMap((item) => remoteById.get(item.id) ?? []),
	];
}
