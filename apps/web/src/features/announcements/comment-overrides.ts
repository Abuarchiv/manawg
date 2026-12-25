import type {
	Announcement,
	AnnouncementComment,
} from '@/features/announcements/components/announcement-types';

/**
 * Replies that must survive background reloads until the server reflects them: one on its way,
 * or `null` for one that is deleted.
 */
export type CommentOverride = AnnouncementComment | null;
export type CommentOverrides = Map<string, Map<string, CommentOverride>>;

export function rememberCommentOverride(
	store: CommentOverrides,
	announcementId: string,
	commentId: string,
	comment: CommentOverride,
): void {
	const overrides = store.get(announcementId) ?? new Map<string, CommentOverride>();
	overrides.set(commentId, comment);
	store.set(announcementId, overrides);
}

export function forgetCommentOverride(
	store: CommentOverrides,
	announcementId: string,
	commentId: string,
): void {
	const overrides = store.get(announcementId);
	if (!overrides) return;
	overrides.delete(commentId);
	if (overrides.size === 0) store.delete(announcementId);
}

export function applyCommentOverrides(store: CommentOverrides, item: Announcement): Announcement {
	const overrides = store.get(item.id);
	if (!overrides) return item;
	const known = new Set(item.comments.map((comment) => comment.id));
	const comments = item.comments.filter((comment) => overrides.get(comment.id) !== null);
	for (const [commentId, override] of overrides) {
		if (known.has(commentId)) continue;
		if (override) comments.push(override);
		else overrides.delete(commentId);
	}
	if (overrides.size === 0) store.delete(item.id);
	const unchanged =
		comments.length === item.comments.length &&
		comments.every((comment, index) => comment === item.comments[index]);
	return unchanged ? item : { ...item, comments };
}
