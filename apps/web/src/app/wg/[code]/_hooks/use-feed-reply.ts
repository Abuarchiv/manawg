'use client';

import { useCallback, useRef, useState } from 'react';
import type { Story } from '@/composition/stories';

export const storyKey = (story: Story): string =>
	`${story.memberId}:${story.kind}:${story.timestamp}`;

/** The feed has one reply field at a time, and below each post what was answered on this visit. */
export function useFeedReply() {
	const [openFor, setOpenFor] = useState<string | null>(null);
	const [sent, setSent] = useState<ReadonlyMap<string, string>>(new Map());
	const trigger = useRef<HTMLElement | null>(null);

	/** Only for this story: a tap on the next one has already opened its field. */
	const close = useCallback((story: Story, giveFocusBack: boolean) => {
		setOpenFor((current) => (current === storyKey(story) ? null : current));
		if (giveFocusBack) trigger.current?.focus({ preventScroll: true });
	}, []);

	return {
		openFor,
		sent,
		close,
		/** A second tap on the same button closes the field again. */
		toggle(story: Story, button: HTMLElement) {
			trigger.current = button;
			const key = storyKey(story);
			if (openFor === key) close(story, true);
			else setOpenFor(key);
		},
		markSent(story: Story, text: string) {
			setSent((current) => new Map(current).set(storyKey(story), text));
			close(story, true);
		},
	};
}

export type FeedReply = ReturnType<typeof useFeedReply>;
