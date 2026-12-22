'use client';

import { SendHorizontal } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { type FormEvent, useRef, useState } from 'react';
import { useToast } from '@/components/ui/Toast';
import { useWg } from '@/components/wg/WgContextProvider';
import type { MemberStories, Story } from '@/composition/stories';
import { explainChatError } from '@/features/chat/chat-errors';
import { type PendingChatSend, postChatMessage } from '@/features/chat/chat-send';
import { useMessage } from '@/shared/i18n/message';
import { cn } from '@/shared/lib/cn';

/** Answers a story in the flat's chat, with the person mentioned and the entry quoted. */
export function StoryReply({
	person,
	story,
	onWriting,
	onSent,
}: {
	person: Pick<MemberStories, 'memberId' | 'name'>;
	story: Story;
	/** The story waits while the field has focus. */
	onWriting?: (writing: boolean) => void;
	/** Set in the feed, where the field opens on demand and closes once sent. */
	onSent?: () => void;
}) {
	const t = useTranslations('home.stories');
	const message = useMessage();
	const toast = useToast();
	const { wg, identity } = useWg();
	const [text, setText] = useState('');
	const [sending, setSending] = useState(false);
	const field = useRef<HTMLInputElement>(null);
	const pending = useRef<PendingChatSend>({ current: null });

	async function send(event: FormEvent) {
		event.preventDefault();
		const reply = text.trim();
		if (!reply || sending) return;
		setSending(true);
		const result = await postChatMessage(
			{
				body: t('replyBody', {
					name: person.name,
					subject: story.subjects.join(', '),
					reply,
				}),
				mentionMemberIds: [person.memberId],
				replyToMessageId: null,
			},
			{
				messagesUrl: `/api/wg/${encodeURIComponent(wg.shareCode)}/chat/messages`,
				memberId: identity.memberId,
				pending: pending.current,
				// Kept in memory only: a reply left behind is not sent again after a reload.
				persistPending: () => true,
			},
		);
		setSending(false);
		if (!result.ok) {
			toast.error(
				result.reason === 'rejected'
					? message(explainChatError('send', result.error))
					: t('replyFailed'),
			);
			return;
		}
		setText('');
		field.current?.blur();
		toast.success(t('replySent'));
		onSent?.();
	}

	return (
		<form
			onSubmit={send}
			className={cn(
				'flex h-13 min-w-0 items-center rounded-full',
				onSent ? 'bg-secondary' : 'flex-1 bg-white/80 text-[#17181a]',
			)}
		>
			<input
				ref={field}
				// biome-ignore lint/a11y/noAutofocus: the field only appears after a tap on "reply".
				autoFocus={Boolean(onSent)}
				value={text}
				onChange={(event) => setText(event.target.value)}
				onFocus={() => onWriting?.(true)}
				onBlur={() => onWriting?.(false)}
				maxLength={500}
				enterKeyHint="send"
				aria-label={t('replyLabel', { name: person.name })}
				placeholder={t('replyPlaceholder')}
				className="h-full min-w-0 flex-1 rounded-full bg-transparent pl-5 text-base outline-none placeholder:text-current placeholder:opacity-65"
			/>
			{text.trim() && (
				<button
					type="submit"
					aria-label={t('replySend')}
					aria-disabled={sending}
					className="mr-1 flex size-11 items-center justify-center rounded-full bg-[#17181a] text-white dark:bg-yellow dark:text-on-yellow aria-disabled:opacity-60"
				>
					<SendHorizontal className="size-5" aria-hidden />
				</button>
			)}
		</form>
	);
}
