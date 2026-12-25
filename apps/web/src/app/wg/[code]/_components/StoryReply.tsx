'use client';

import { motion } from 'motion/react';
import { useTranslations } from 'next-intl';
import { type FormEvent, useEffect, useRef, useState } from 'react';
import { CheckIcon } from '@/components/ui/icons';
import type { Story } from '@/composition/stories';
import { QUICK_REACTIONS } from '@/features/chat/chat-pure';
import { cn } from '@/shared/lib/cn';
import { postId, type Replies, useReplyField } from '../_hooks/use-replies';
import { QuickReactions, SendButton } from './ReplyParts';

/** How long the story says that the answer has arrived. */
const SENT_MS = 2200;

/** Answers the story on screen; the story waits as long as something is being written. */
export function StoryReply({
	story,
	replies,
	onWriting,
	onSent,
}: {
	story: Story;
	replies: Replies;
	onWriting: (writing: boolean) => void;
	onSent: () => void;
}) {
	const t = useTranslations('home.stories');
	const { text, sending, error, write, submit } = useReplyField(story, replies);
	const [focused, setFocused] = useState(false);
	const [sent, setSent] = useState<string | null>(null);
	const field = useRef<HTMLInputElement>(null);
	const post = postId(story);
	const label = t(post ? 'replyPostPlaceholder' : 'replyPlaceholder');
	const waits = focused || sending || text.trim() !== '';
	// A story that ran on would take the unsent words out of sight.
	useEffect(() => onWriting(waits), [waits, onWriting]);
	// The next story starts without a field in use.
	useEffect(() => () => onWriting(false), [onWriting]);
	useEffect(() => {
		if (!sent) return;
		const timer = setTimeout(() => setSent(null), SENT_MS);
		return () => clearTimeout(timer);
	}, [sent]);

	async function send(words: string) {
		if (!(await submit(words))) return;
		setSent(words);
		field.current?.blur();
		onSent();
	}

	return (
		<form
			onSubmit={(event: FormEvent) => {
				event.preventDefault();
				void send(text.trim());
			}}
			className="flex min-w-0 flex-[999_1_9rem] flex-col gap-2"
		>
			<div className="absolute inset-x-[16px] bottom-full flex flex-col items-center gap-2 text-[#17181a]">
				{sent && (
					<motion.span
						aria-hidden
						initial={{ y: 40, scale: 0.7, opacity: 0 }}
						animate={{ y: [40, 0, -260], scale: [0.7, 1.3, 1], opacity: [0, 1, 0] }}
						transition={{ duration: 1.4, times: [0, 0.35, 1], ease: 'easeInOut' }}
						className={cn(
							'max-w-[85%] motion-reduce:hidden',
							// An emoji flies on its own, words in a bubble of their own above any picture.
							QUICK_REACTIONS.some((emoji) => emoji === sent)
								? 'text-[64px] leading-none'
								: 'rounded-[24px] bg-[#17181a] px-[18px] py-[10px] text-lg leading-snug font-semibold break-words text-white',
						)}
					>
						{sent}
					</motion.span>
				)}
				<p role="status" className="contents">
					{sent && (
						<span className="flex items-center gap-[8px] rounded-[20px] bg-white px-[16px] py-[8px] text-sm font-semibold shadow-float motion-safe:animate-in motion-safe:fade-in motion-safe:zoom-in-90">
							<span className="flex size-[20px] shrink-0 items-center justify-center rounded-full bg-[#17784a] text-white">
								<CheckIcon className="size-[14px]" strokeWidth={3} aria-hidden />
							</span>
							{t(post ? 'replyPosted' : 'replySent')}
						</span>
					)}
				</p>
				{error && (
					<p
						role="alert"
						className="w-full rounded-[20px] bg-white px-[16px] py-[10px] text-sm font-medium text-pretty shadow-float"
					>
						{error}
					</p>
				)}
				{(focused || sending) && !text && (
					<QuickReactions
						sending={sending}
						onPick={(emoji) => void send(emoji)}
						className="w-full rounded-full bg-white/90 px-[8px] py-[4px] motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-4"
					/>
				)}
			</div>
			<div className="flex h-[52px] min-w-0 items-center rounded-full bg-white/80 pr-1 text-[#17181a]">
				<input
					ref={field}
					value={text}
					onChange={(event) => write(event.target.value)}
					onFocus={() => setFocused(true)}
					onBlur={() => setFocused(false)}
					maxLength={500}
					enterKeyHint="send"
					autoComplete="off"
					aria-label={`${story.memberName}: ${label}`}
					placeholder={label}
					className="h-full min-w-0 flex-1 rounded-full bg-transparent pl-[18px] text-base text-ellipsis outline-none placeholder:text-current placeholder:opacity-65"
				/>
				{text.trim() && <SendButton sending={sending} />}
			</div>
		</form>
	);
}
