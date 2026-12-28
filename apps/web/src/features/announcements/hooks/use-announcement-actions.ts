import { useTranslations } from 'next-intl';
import { type MutableRefObject, useRef } from 'react';
import { mutationError } from '@/core/http/error-codes';
import { createIdempotencyKey, shouldReleaseIdempotencyKey } from '@/core/http/idempotency-key';
import { apiFetch } from '@/core/infra/api-client';
import {
	type AnnouncementEditResult,
	withToggledReaction,
} from '@/features/announcements/announcement-edits';
import {
	announcementActionError,
	announcementEditError,
} from '@/features/announcements/announcement-errors';
import { deliveryWarning } from '@/features/announcements/announcement-warning';
import { isAnnouncementArchived } from '@/features/announcements/announcement-workflow';
import type { CommentOverrides } from '@/features/announcements/comment-overrides';
import type {
	Announcement,
	AnnouncementKind,
	AnnouncementStatus,
	ReactionKey,
} from '@/features/announcements/components/announcement-types';
import { type Message, useMessage } from '@/shared/i18n/message';
import { announcementListEdits } from './announcement-list-edits';
import type {
	AnnouncementPageContext,
	AnnouncementReactionResponse,
	AnnouncementWriteResponse,
} from './announcement-page-context';
import { useAnnouncementComments } from './use-announcement-comments';

/** Noticeboard cards: pin, status, reactions, replies and delete. */
export function useAnnouncementActions(
	ctx: AnnouncementPageContext,
	commentOverridesRef: MutableRefObject<CommentOverrides>,
) {
	const {
		identity,
		members,
		toast,
		encodedShareCode,
		isPending,
		start,
		end,
		setActionError,
		itemsRef,
		commitItems,
		load,
	} = ctx;
	const render = useMessage();
	const tShell = useTranslations('shell.ui');
	const reactionIdempotencyKeysRef = useRef(new Map<string, { active: boolean; key: string }>());
	const { updateItem, dropVanishedAnnouncement, captureFields } = announcementListEdits(
		ctx,
		commentOverridesRef,
	);
	const comments = useAnnouncementComments(ctx, commentOverridesRef);

	async function patchAnnouncement(
		id: string,
		body: {
			pinned?: boolean;
			status?: AnnouncementStatus;
			kind?: AnnouncementKind;
			content?: string;
			expectedUpdatedAt?: string;
		},
		pendingKey: string,
		rollback: () => void,
		onSuccess?: () => void,
		onError: (error: string) => void = (error) => setActionError(announcementActionError(error)),
	): Promise<boolean> {
		if (isPending(pendingKey)) return false;
		start(pendingKey);
		const res = await apiFetch<AnnouncementWriteResponse>(
			`/api/wg/${encodedShareCode}/announcements/${encodeURIComponent(id)}`,
			{
				method: 'PATCH',
				memberId: identity.memberId,
				body: JSON.stringify(body),
			},
		);
		end(pendingKey);
		if (!res.ok) {
			if (res.status === 404 && res.error === 'announcement_not_found') {
				dropVanishedAnnouncement(id);
			} else {
				rollback();
				onError(res.error);
			}
			return false;
		}
		const warning = deliveryWarning(res.data.warning);
		if (warning) toast.info(render(warning));
		onSuccess?.();
		// Background merge: a tap must not shove new posts of others into the list under the reader.
		void load('background');
		return true;
	}

	function togglePinned(announcement: Announcement): void {
		const pendingKey = `${announcement.id}:pin`;
		if (isPending(pendingKey)) return;
		const rollback = captureFields(announcement.id, ['pinnedAt']);
		updateItem(announcement.id, (item) => ({
			...item,
			pinnedAt: item.pinnedAt ? null : new Date().toISOString(),
		}));
		void patchAnnouncement(
			announcement.id,
			{ pinned: !announcement.pinnedAt },
			pendingKey,
			rollback,
		);
	}

	async function setStatus(
		id: string,
		status: AnnouncementStatus,
		onSuccess?: () => void,
	): Promise<boolean> {
		const pendingKey = `${id}:status`;
		if (isPending(pendingKey)) return false;
		const rollback = captureFields(id, ['status', 'resolvedAt', 'resolvedByMemberId']);
		const resolved = status === 'resolved';
		updateItem(id, (item) => ({
			...item,
			status,
			resolvedAt: resolved ? new Date().toISOString() : null,
			resolvedByMemberId: resolved ? identity.memberId : null,
		}));
		return patchAnnouncement(id, { status }, pendingKey, rollback, onSuccess);
	}

	/** A resolved post is gone from the board, so the toast about it brings the way back. */
	function resolve({ id }: Announcement): void {
		// Success toast only after the server responds, otherwise it contradicts the rollback on errors.
		void setStatus(id, 'resolved', () =>
			toast.success(render({ key: 'pinboard.notices.resolved' }), {
				action: { label: tShell('undo'), onAction: () => void setStatus(id, 'open') },
			}),
		);
	}

	/** The post as it was before somebody resolved it or the viewer ticked it off. */
	async function bringBack(post: Announcement): Promise<boolean> {
		if (post.status === 'resolved' && !(await setStatus(post.id, 'open'))) return false;
		if (!isAnnouncementArchived({ ...post, status: 'open' }, Date.now())) return true;
		for (const reaction of post.myReactions)
			if (reaction !== 'take' && !(await toggleReaction(post, reaction))) return false;
		return true;
	}

	/** Text and type of a manual post; the editor closes, or stays and shows the error itself. */
	async function editAnnouncement(
		announcement: Announcement,
		next: { content: string; kind: AnnouncementKind },
	): Promise<AnnouncementEditResult> {
		const body: { content?: string; kind?: AnnouncementKind } = {};
		if (next.content !== announcement.content) body.content = next.content;
		if (next.kind !== announcement.kind) body.kind = next.kind;
		let failure = { conflict: false, error: announcementEditError('') };
		const saved = await patchAnnouncement(
			announcement.id,
			announcement.updatedAt ? { ...body, expectedUpdatedAt: announcement.updatedAt } : body,
			`${announcement.id}:edit`,
			() => undefined,
			() => updateItem(announcement.id, (item) => ({ ...item, ...body })),
			(error) => {
				failure = {
					conflict: error === 'announcement_changed',
					error: announcementEditError(error),
				};
				if (failure.conflict) void load();
			},
		);
		return saved ? 'saved' : failure;
	}

	async function toggleReaction(
		announcement: Announcement,
		reaction: ReactionKey,
	): Promise<boolean> {
		const pendingKey = `${announcement.id}:reaction:${reaction}`;
		if (isPending(pendingKey)) return false;
		const active = announcement.myReactions.includes(reaction);
		// Shown once the server has it: "you are on it" is a promise to the others.
		const toggle = () =>
			updateItem(announcement.id, (item) =>
				// A refresh may have brought it already.
				item.myReactions.includes(reaction) === active
					? withToggledReaction(item, reaction, active, {
							memberId: identity.memberId,
							name: identity.name,
							color: members.find((member) => member.id === identity.memberId)?.color ?? null,
						})
					: item,
			);
		const reactionRequestKey = `${announcement.id}:${reaction}`;
		const pendingReaction = reactionIdempotencyKeysRef.current.get(reactionRequestKey);
		const idempotencyKey =
			pendingReaction?.active === !active ? pendingReaction.key : createIdempotencyKey();
		if (!idempotencyKey) {
			setActionError({ key: 'pinboard.errors.reactionKeyUnavailable' });
			return false;
		}
		reactionIdempotencyKeysRef.current.set(reactionRequestKey, {
			active: !active,
			key: idempotencyKey,
		});
		start(pendingKey);
		const res = await apiFetch<AnnouncementReactionResponse>(
			`/api/wg/${encodedShareCode}/announcements/${encodeURIComponent(announcement.id)}/reactions`,
			{
				method: 'POST',
				memberId: identity.memberId,
				headers: { 'Idempotency-Key': idempotencyKey },
				body: JSON.stringify({ reaction, active: !active }),
			},
		);
		end(pendingKey);
		if (!res.ok) {
			if (shouldReleaseIdempotencyKey(res.status, res.error)) {
				reactionIdempotencyKeysRef.current.delete(reactionRequestKey);
			}
			if (res.status === 404 && res.error === 'announcement_not_found') {
				dropVanishedAnnouncement(announcement.id);
			} else if (res.status === 404 && res.error === 'reaction_not_found' && active) {
				toggle();
				setActionError({ key: 'pinboard.errors.reactionAlreadyRemoved' });
			} else {
				setActionError(announcementActionError(res.error));
				// Someone else resolved the post meanwhile: show the real state right away.
				if (res.error === 'announcement_resolved') void load('background');
			}
			return false;
		}
		reactionIdempotencyKeysRef.current.delete(reactionRequestKey);
		toggle();
		const warning = deliveryWarning(res.data.warning);
		if (warning) toast.info(render(warning));
		void load('background');
		return true;
	}

	/** The dialog shows the error itself: null = removed (or already gone), otherwise the message. */
	async function remove(id: string): Promise<Message | null> {
		const failed: Message = { key: 'pinboard.errors.removeFailed' };
		if (isPending(id)) return failed;
		start(id);
		const res = await apiFetch<Record<string, never>>(
			`/api/wg/${encodedShareCode}/announcements/${encodeURIComponent(id)}`,
			{
				method: 'DELETE',
				memberId: identity.memberId,
			},
		);
		end(id);
		if (!res.ok) {
			if (res.status === 404 && res.error === 'announcement_not_found') {
				dropVanishedAnnouncement(id);
				return null;
			}
			if (res.status === 403) {
				return { key: 'pinboard.errors.removeForbidden' };
			}
			return mutationError({ key: 'pinboard.errors.removeSubject' }, res.error, {}, failed);
		}
		commitItems(itemsRef.current.filter((item) => item.id !== id));
		void load('background');
		return null;
	}

	return {
		togglePinned,
		resolve,
		bringBack,
		editAnnouncement,
		toggleReaction,
		addComment: comments.addComment,
		updateComment: comments.updateComment,
		deleteComment: comments.deleteComment,
		remove,
	};
}
