import { previewBody } from '@/core/utils/preview-body';

const PUSH_TITLE_MAX = 120;

/** Push title of a pinboard event: one line, cut by code point so an emoji is never split. */
export function announcementPushTitle(content: string): string {
	return previewBody(content, PUSH_TITLE_MAX);
}

/**
 * Push title of a post or of a reply to it; null when the post is pinned. Either may hold the Wi-Fi
 * password, which has no place on a lock screen, so the push only says that there is something new.
 */
export function postPushTitle(post: { content: string; pinnedAt: Date | null }): string | null {
	return post.pinnedAt ? null : announcementPushTitle(post.content);
}
