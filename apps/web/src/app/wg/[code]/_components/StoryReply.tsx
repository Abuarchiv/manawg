'use client';

import { useTranslations } from 'next-intl';
import { type FormEvent, useEffect, useRef, useState } from 'react';
import { useToast } from '@/components/ui/Toast';
import type { Story } from '@/composition/stories';
import { useReplySend } from '../_hooks/use-reply-send';
import { QuickReactions, SendButton } from './ReplyParts';

/** Answers the story on screen; the story waits as long as something is being written. */
export function StoryReply({
	story,
	onWriting,
	onSent,
}: {
	story: Story;
	onWriting: (writing: boolean) => void;
	onSent: () => void;
}) {
	const t = useTranslations('home.stories');
	const toast = useToast();
	const [text, setText] = useState('');
	const [focused, setFocused] = useState(false);
	const { sending, send } = useReplySend(story);
	const field = useRef<HTMLInputElement>(null);
	// The next story starts without a field in use.
	useEffect(() => () => onWriting(false), [onWriting]);

	async function submit(words: string) {
		if (!(await send(words))) return;
		setText('');
		setFocused(false);
		onWriting(false);
		field.current?.blur();
		toast.success(t('replySent'));
		onSent();
	}

	return (
		<>
			{focused && !text && (
				<QuickReactions
					sending={sending}
					onPick={(emoji) => void submit(emoji)}
					className="absolute inset-x-4 bottom-full rounded-full bg-white/90 px-2 py-1 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-4"
				/>
			)}
			<form
				onSubmit={(event: FormEvent) => {
					event.preventDefault();
					void submit(text.trim());
				}}
				className="flex h-13 min-w-0 flex-1 items-center rounded-full bg-white/80 pr-1 text-[#17181a]"
			>
				<input
					ref={field}
					value={text}
					onChange={(event) => setText(event.target.value)}
					onFocus={() => {
						setFocused(true);
						onWriting(true);
					}}
					onBlur={() => {
						setFocused(false);
						// A story that ran on would take the unsent words with it.
						onWriting(Boolean(text.trim()));
					}}
					maxLength={500}
					enterKeyHint="send"
					autoComplete="off"
					aria-label={t('replyLabel', { name: story.memberName })}
					placeholder={t('replyPlaceholder')}
					className="h-full min-w-0 flex-1 rounded-full bg-transparent text-ellipsis pl-5 text-base outline-none placeholder:text-current placeholder:opacity-65"
				/>
				{text.trim() && <SendButton sending={sending} />}
			</form>
		</>
	);
}
