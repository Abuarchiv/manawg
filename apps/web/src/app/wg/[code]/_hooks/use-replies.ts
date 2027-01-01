'use client';

import { useTranslations } from 'next-intl';
import { useMemo, useRef, useState } from 'react';
import { useWg } from '@/components/wg/WgContextProvider';
import type { PostAnswer } from '@/composition/activity-types';
import type { Story } from '@/composition/stories';
import { useCachedFetch } from '@/core/hooks/use-cached-fetch';
import { resolveIdempotencyKey, shouldReleaseIdempotencyKey } from '@/core/http/idempotency-key';
import { apiFetch } from '@/core/infra/api-client';
import { buildDraftKey, readDraft, removeDraft, writeDraft } from '@/core/offline/drafts';
import { useWgChange } from '@/core/sync/wg-changes';
import { explainChatError } from '@/features/chat/chat-errors';
import { type PendingChatSend, postChatMessage } from '@/features/chat/chat-send';
import type { ChatMessageDto } from '@/features/chat/chat-types';
import { type Message, useMessage } from '@/shared/i18n/message';
import { chatAnswers, storyKey } from '../_components/chat-answers';

type Sent = { ok: true; answer: PostAnswer } | { ok: false; error: Message };

/** A post on the pinboard is answered there; anything else has no thread, so it goes to the chat. */
export const postId = (story: Story): string | undefined => story.href?.split('#announcement-')[1];

/**
 * Answers to the entries of the flat, for the feed and the stories alike: what was written so far,
 * what is on its way and what already stands below an entry.
 */
export function useReplies(told: readonly Story[], reload: () => void) {
	const t = useTranslations('home.stories');
	const message = useMessage();
	const { wg, identity, members } = useWg();
	const { memberId } = identity;
	const base = `/api/wg/${encodeURIComponent(wg.shareCode)}`;
	/** The feed has one field at a time. */
	const [openFor, setOpenFor] = useState<string | null>(null);
	const trigger = useRef<HTMLElement | null>(null);
	const [sending, setSending] = useState<ReadonlySet<string>>(new Set());
	const [errors, setErrors] = useState<ReadonlyMap<string, string>>(new Map());
	const [sent, setSent] = useState<ReadonlyMap<string, PostAnswer[]>>(new Map());
	const pending = useRef(new Map<string, PendingChatSend>());

	const chat = useCachedFetch<{ messages: ChatMessageDto[] }>(`${base}/chat/messages?limit=50`, {
		memberId,
	});
	useWgChange('chat', () => void chat.refresh());
	const fromChat = useMemo(
		() => chatAnswers(chat.data?.messages ?? [], members, told, wg.timeZone),
		[chat.data, members, told, wg.timeZone],
	);

	// A post shares its draft with the thread on the pinboard.
	const draftKey = (story: Story) =>
		`${buildDraftKey(wg.shareCode, memberId, 'announcement')}:${postId(story) ?? storyKey(story)}:reply`;
	const draft = (story: Story) =>
		readDraft<{ content?: string }>(draftKey(story))?.content?.toString() ?? '';

	function setError(key: string, error: string | null) {
		setErrors((current) => {
			const next = new Map(current);
			if (error) next.set(key, error);
			else next.delete(key);
			return next;
		});
	}

	async function sendComment(id: string, content: string, slot: PendingChatSend): Promise<Sent> {
		const key = resolveIdempotencyKey(slot.current, content);
		if (!key) return { ok: false, error: { key: 'home.stories.replyFailed' } };
		slot.current = { fingerprint: content, key, createdAtMs: null };
		const res = await apiFetch<{ comment: { createdAt: string } }>(
			`${base}/announcements/${encodeURIComponent(id)}/comments`,
			{
				method: 'POST',
				memberId,
				headers: { 'Idempotency-Key': key },
				body: JSON.stringify({ content }),
			},
		);
		if (res.ok || shouldReleaseIdempotencyKey(res.status, res.error)) slot.current = null;
		if (res.ok)
			return {
				ok: true,
				answer: { memberName: identity.name, text: content, timestamp: res.data.comment.createdAt },
			};
		return {
			ok: false,
			error:
				res.error === 'announcement_not_found'
					? { key: 'pinboard.errors.vanished' }
					: explainChatError('send', res.error),
		};
	}

	/** Mentions the person and quotes the entry, so the message makes sense in the chat. */
	async function sendMessage(story: Story, reply: string, slot: PendingChatSend): Promise<Sent> {
		const result = await postChatMessage(
			{
				body: t('replyBody', {
					name: story.memberName,
					subject: story.subjects.join(', '),
					reply,
				}),
				mentionMemberIds: [story.memberId],
				replyToMessageId: null,
			},
			{
				messagesUrl: `${base}/chat/messages`,
				memberId,
				pending: slot,
				// Kept in memory only: a reply left behind is not sent again after a reload.
				persistPending: () => true,
			},
		);
		if (result.ok)
			return {
				ok: true,
				answer: { memberName: identity.name, text: reply, timestamp: result.message.createdAt },
			};
		return {
			ok: false,
			error:
				result.reason === 'rejected'
					? explainChatError('send', result.error)
					: { key: 'home.stories.replyFailed' },
		};
	}

	return {
		openFor,
		/** Only for this story: a tap on the next one has already opened its field. */
		close(story: Story, giveFocusBack: boolean) {
			setOpenFor((current) => (current === storyKey(story) ? null : current));
			if (giveFocusBack) trigger.current?.focus({ preventScroll: true });
		},
		/** A second tap on the same button closes the field again. */
		toggle(story: Story, button: HTMLElement) {
			trigger.current = button;
			const key = storyKey(story);
			setOpenFor((current) => (current === key ? null : key));
		},
		/** The story on screen brings its own field with the same draft. */
		closeField: () => setOpenFor(null),
		draft,
		write(story: Story, text: string) {
			setError(storyKey(story), null);
			if (text.trim()) writeDraft(draftKey(story), { content: text });
			else removeDraft(draftKey(story));
		},
		isSending: (story: Story) => sending.has(storyKey(story)),
		error: (story: Story) => errors.get(storyKey(story)),
		/** Everything written below an entry that is known here, oldest first. */
		answers(story: Story): PostAnswer[] {
			const key = storyKey(story);
			const known = [
				...(story.answer ? [story.answer] : []),
				...(fromChat.get(key) ?? []),
				...(sent.get(key) ?? []),
			];
			return [...new Map(known.map((answer) => [answer.timestamp, answer])).values()].sort((a, b) =>
				a.timestamp.localeCompare(b.timestamp),
			);
		},
		/** Resolves to whether the server has it; until then the draft stays. */
		async send(story: Story, words: string): Promise<boolean> {
			const key = storyKey(story);
			if (!words || sending.has(key)) return false;
			setSending((current) => new Set(current).add(key));
			setError(key, null);
			const slot = pending.current.get(key) ?? { current: null };
			pending.current.set(key, slot);
			const post = postId(story);
			const result = await (post
				? sendComment(post, words, slot)
				: sendMessage(story, words, slot));
			setSending((current) => new Set([...current].filter((other) => other !== key)));
			if (!result.ok) {
				setError(key, message(result.error));
				return false;
			}
			setSent((current) => new Map(current).set(key, [...(current.get(key) ?? []), result.answer]));
			if (draft(story).trim() === words) removeDraft(draftKey(story));
			// The number of answers below the post comes with the next read.
			if (post) reload();
			return true;
		},
	};
}

export type Replies = ReturnType<typeof useReplies>;

/** What the field below a post and the one in a story have in common. */
export function useReplyField(story: Story, replies: Replies) {
	const [text, setText] = useState(() => replies.draft(story));
	return {
		text,
		sending: replies.isSending(story),
		error: replies.error(story),
		write(next: string) {
			setText(next);
			replies.write(story, next);
		},
		async submit(words: string): Promise<boolean> {
			const sent = await replies.send(story, words);
			// What was typed on while the answer was on its way stays.
			if (sent) setText((current) => (current.trim() === words ? '' : current));
			return sent;
		},
	};
}
