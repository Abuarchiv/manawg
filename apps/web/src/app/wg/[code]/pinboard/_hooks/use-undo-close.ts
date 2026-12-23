import { useTranslations } from 'next-intl';
import { useEffect, useRef } from 'react';
import { useToast } from '@/components/ui/Toast';
import { apiFetch } from '@/core/infra/api-client';
import { announcementActionError } from '@/features/announcements/announcement-errors';
import { isAnnouncementArchived } from '@/features/announcements/announcement-workflow';
import type {
	Announcement,
	ReactionKey,
} from '@/features/announcements/components/announcement-types';
import type { useAnnouncementsPage } from '@/features/announcements/hooks/use-announcements-page';
import { useMessage } from '@/shared/i18n/message';

/**
 * A closed or acknowledged post is gone from the board, so the toast about it brings the way back.
 * The board's actions raise that toast themselves once the server has answered; the same text
 * again, now with a button, takes its place.
 */
export function useUndoClose({
	wg,
	identity,
	items,
	isPending,
	load,
	stableToggleStatus,
	stableToggleReaction,
}: Pick<
	ReturnType<typeof useAnnouncementsPage>,
	'wg' | 'identity' | 'items' | 'isPending' | 'load' | 'stableToggleStatus' | 'stableToggleReaction'
>) {
	const tShell = useTranslations('shell.ui');
	const render = useMessage();
	const toast = useToast();
	/** Actions sent and not answered yet, by the key the board marks them pending with. */
	const sent = useRef(new Map<string, { id: string; reaction?: ReactionKey }>());

	async function reopen(id: string): Promise<void> {
		const res = await apiFetch(
			`/api/wg/${encodeURIComponent(wg.shareCode)}/announcements/${encodeURIComponent(id)}`,
			{
				method: 'PATCH',
				memberId: identity.memberId,
				body: JSON.stringify({ status: 'open' }),
			},
		);
		if (!res.ok) toast.error(render(announcementActionError(res.error)));
		void load('background');
	}

	// Runs after every render: the pending marks are a ref, and a settled one always renders.
	useEffect(() => {
		for (const [key, { id, reaction }] of sent.current) {
			if (isPending(key)) continue;
			sent.current.delete(key);
			const post = items.find((item) => item.id === id);
			if (!post || !isAnnouncementArchived(post, Date.now())) continue;
			// The mark goes away just before the plain toast comes; this one has to be the later of the two.
			setTimeout(() => {
				if (reaction) {
					toast.info(render({ key: 'pinboard.notices.archived' }), {
						action: { label: tShell('undo'), onAction: () => stableToggleReaction(post, reaction) },
					});
				} else {
					toast.success(render({ key: 'pinboard.notices.resolved' }), {
						action: { label: tShell('undo'), onAction: () => void reopen(id) },
					});
				}
			});
		}
	});

	return {
		toggleStatus(post: Announcement): void {
			sent.current.set(`${post.id}:status`, { id: post.id });
			stableToggleStatus(post);
		},
		toggleReaction(post: Announcement, reaction: ReactionKey): void {
			sent.current.set(`${post.id}:reaction:${reaction}`, { id: post.id, reaction });
			stableToggleReaction(post, reaction);
		},
	};
}
