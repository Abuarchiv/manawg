import { useQueryClient } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import { withToggledReaction } from '@/features/announcements/announcement-edits';
import { announcementActionError } from '@/features/announcements/announcement-errors';
import type {
	Announcement,
	AnnouncementComment,
	AnnouncementStatus,
	ReactionKey,
} from '@/features/announcements/components/announcement-types';
import type { Message } from '@/shared/i18n/message';
import { useSnackbar } from '~/components/snackbar';
import { api, errorCode } from '~/lib/api';
import { writeError } from '~/lib/api-errors';
import { errorFeedback, tapFeedback } from '~/lib/haptics';
import { useT } from '~/lib/i18n';
import { sameBody } from '~/lib/idempotent';
import { usePeople } from '~/lib/people';
import { type Board, flatKey, flatPath } from '~/lib/queries';
import { useFlat } from '~/lib/session';
import { useIdempotent } from '~/lib/use-idempotent';

const GONE = 'announcement_not_found';

/** What acknowledges a post that asks for nothing else. */
export const ackOf = ({ kind }: Pick<Announcement, 'kind'>): ReactionKey =>
	kind === 'decision' ? 'ok' : 'seen';

/**
 * What one does with a post of the noticeboard. It shows once the server has it, as on the web:
 * "you are on it" is a promise to the others. A refusal is said in a notice; each answers whether
 * it worked, and `onGone` hears of a post that somebody else has deleted meanwhile.
 */
export function useBoardActions(onGone?: () => void) {
	const flat = useFlat();
	const client = useQueryClient();
	const idempotent = useIdempotent();
	const show = useSnackbar();
	const t = useT();
	const { find } = usePeople();
	const key = flatKey(flat, 'announcements');
	/** The posts a write is on its way for; one write per post. */
	const [busy, setBusy] = useState<readonly string[]>([]);
	const writing = useRef(new Set<string>());

	const edit = (id: string, change: (post: Announcement) => Announcement[]) =>
		client.setQueryData<Board>(
			key,
			(data) =>
				data && {
					...data,
					announcements: data.announcements.flatMap((post) =>
						post.id === id ? change(post) : [post],
					),
				},
		);

	async function write(
		id: string,
		run: () => Promise<void>,
		refusal: (code: string) => Message = announcementActionError,
	): Promise<boolean> {
		if (writing.current.has(id)) return false;
		writing.current.add(id);
		setBusy([...writing.current]);
		try {
			await client.cancelQueries({ queryKey: key });
			await run();
			return true;
		} catch (error) {
			const code = errorCode(error);
			errorFeedback();
			if (code === GONE) edit(id, () => []);
			const message = code === GONE ? { key: 'pinboard.errors.vanished' as const } : refusal(code);
			show({ text: t(writeError(code, message)) });
			if (code === GONE) onGone?.();
			return false;
		} finally {
			writing.current.delete(id);
			setBusy([...writing.current]);
			void client.invalidateQueries({ queryKey: key });
			void client.invalidateQueries({ queryKey: flatKey(flat, 'dashboard') });
		}
	}

	const react = (post: Announcement, reaction: ReactionKey) => {
		const active = post.myReactions.includes(reaction);
		const body = { reaction, active: !active };
		tapFeedback();
		return write(post.id, async () => {
			await idempotent(`${post.id}:${reaction}`, sameBody(body), (idempotencyKey) =>
				api(flatPath(flat, `announcements/${post.id}/reactions`), {
					method: 'POST',
					body,
					memberId: flat.memberId,
					idempotencyKey,
				}),
			);
			const me = { memberId: flat.memberId, name: find(flat.memberId)?.name ?? '', color: null };
			edit(post.id, (item) => [
				// A refresh may have brought it already.
				item.myReactions.includes(reaction) === active
					? withToggledReaction(item, reaction, active, me)
					: item,
			]);
		});
	};

	/** Acknowledges a post that then leaves the board; the notice brings it back. */
	async function tickOff(post: Announcement): Promise<boolean> {
		const ack = ackOf(post);
		const without = { ...post, myReactions: post.myReactions.filter((given) => given !== ack) };
		// Ticked off before the newest reply: given once more, it counts from now.
		const again = post.myReactions.includes(ack);
		if (again && !(await react(post, ack))) return false;
		if (!(await react(without, ack))) return false;
		const ticked = { ...without, myReactions: [...without.myReactions, ack] };
		show({
			text: t('pinboard.notices.archived'),
			// The time of the first tick is gone, so there is no way back to that state.
			...(again
				? {}
				: { action: { label: t('shell.ui.undo'), onPress: () => void react(ticked, ack) } }),
		});
		return true;
	}

	const patch = (id: string, body: { status: AnnouncementStatus } | { pinned: boolean }) =>
		write(id, async () => {
			await api(flatPath(flat, `announcements/${id}`), {
				method: 'PATCH',
				body,
				memberId: flat.memberId,
			});
			edit(id, (item) => [
				'status' in body
					? { ...item, status: body.status }
					: { ...item, pinnedAt: body.pinned ? new Date().toISOString() : null },
			]);
		});

	async function resolve({ id }: Announcement): Promise<boolean> {
		if (!(await patch(id, { status: 'resolved' }))) return false;
		show({
			text: t('pinboard.notices.resolved'),
			action: { label: t('shell.ui.undo'), onPress: () => void patch(id, { status: 'open' }) },
		});
		return true;
	}

	const togglePinned = ({ id, pinnedAt }: Announcement) => patch(id, { pinned: !pinnedAt });

	const remove = ({ id }: Announcement) =>
		write(
			id,
			async () => {
				await api(flatPath(flat, `announcements/${id}`), {
					method: 'DELETE',
					memberId: flat.memberId,
				});
				edit(id, () => []);
			},
			(code) => ({
				key:
					code === 'not_owner' ? 'pinboard.errors.removeForbidden' : 'pinboard.errors.removeFailed',
			}),
		);

	const reply = ({ id }: Announcement, content: string) => {
		const body = { content };
		return write(
			id,
			async () => {
				const { comment } = await idempotent(`reply:${id}`, sameBody(body), (idempotencyKey) =>
					api<{ comment: AnnouncementComment }>(flatPath(flat, `announcements/${id}/comments`), {
						method: 'POST',
						body,
						memberId: flat.memberId,
						idempotencyKey,
					}),
				);
				edit(id, (item) => [
					{
						...item,
						comments: [...item.comments.filter((other) => other.id !== comment.id), comment],
					},
				]);
			},
			() => ({ key: 'pinboard.footer.replyFailed' }),
		);
	};

	const removeReply = ({ id }: Announcement, replyId: string) =>
		write(
			id,
			async () => {
				await api(flatPath(flat, `announcements/${id}/comments/${replyId}`), {
					method: 'DELETE',
					memberId: flat.memberId,
				});
				edit(id, (item) => [
					{ ...item, comments: item.comments.filter((other) => other.id !== replyId) },
				]);
			},
			() => ({ key: 'pinboard.comment.removeFailed' }),
		);

	return { busy, react, tickOff, resolve, togglePinned, remove, reply, removeReply };
}
