'use client';

import { SendHorizontal } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { type FormEvent, useRef, useState } from 'react';
import { useToast } from '@/components/ui/Toast';
import { useWg } from '@/components/wg/WgContextProvider';
import type { MemberStories, Story } from '@/composition/stories';
import { explainChatError } from '@/features/chat/chat-errors';
import { QUICK_REACTIONS } from '@/features/chat/chat-pure';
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
	const tChat = useTranslations('chat.menu');
	const message = useMessage();
	const toast = useToast();
	const { wg, identity } = useWg();
	const [text, setText] = useState('');
	const [writing, setWriting] = useState(false);
	const [sending, setSending] = useState(false);
	const field = useRef<HTMLInputElement>(null);
	const pending = useRef<PendingChatSend>({ current: null });

	function changeWriting(next: boolean) {
		setWriting(next);
		onWriting?.(next);
	}

	async function send(reply: string) {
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

	const form = (
		<form
			onSubmit={(event: FormEvent) => {
				event.preventDefault();
				void send(text.trim());
			}}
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
				onFocus={() => changeWriting(true)}
				onBlur={() => changeWriting(false)}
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

	return (
		<>
			{/* A tap on one of them is the whole answer, as below any story. */}
			{(onSent || writing) && !text && (
				<div
					className={cn(
						'grid grid-cols-6 justify-items-center',
						!onSent &&
							'absolute inset-x-4 bottom-full rounded-full bg-white/90 px-2 py-1 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-4',
					)}
				>
					{QUICK_REACTIONS.map((emoji) => (
						<button
							key={emoji}
							type="button"
							aria-label={tChat('reactWith', { emoji })}
							aria-disabled={sending}
							// Keeps the field focused, or this row would be gone before the click arrives.
							onPointerDown={(event) => event.preventDefault()}
							onClick={() => void send(emoji)}
							className="flex size-12 items-center justify-center rounded-full text-3xl outline-none focus-visible:ring-3 focus-visible:ring-ring motion-safe:transition-transform motion-safe:active:scale-140 aria-disabled:opacity-60"
						>
							{emoji}
						</button>
					))}
				</div>
			)}
			{form}
		</>
	);
}
