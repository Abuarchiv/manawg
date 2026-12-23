'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useId, useState } from 'react';
import { ThingPhoto } from '@/components/ui/thing';
import { useWg } from '@/components/wg/WgContextProvider';
import type { Story } from '@/composition/stories';
import { apiFetch } from '@/core/infra/api-client';
import { cn } from '@/shared/lib/cn';
import { postId } from '../_hooks/use-replies';
import { ground } from './FeedPictures';
import { MarkedTimes } from './MarkedTimes';
import { noteSize, storyThings } from './story-things';

/** Shorter texts are never cut, so three dots at their end were written by hand. */
const CUT_FROM = 90;

/**
 * The words of a post. With a picture they stand on a slip of paper and the thing lies on its lower
 * corner; words alone are enough otherwise, as in any chat. A long text opens where it is.
 */
export function NotePost({ story, pictured }: { story: Story; pictured: boolean }) {
	const t = useTranslations('home.forYou');
	const tFeed = useTranslations('home.feed');
	const { wg, identity } = useWg();
	const router = useRouter();
	const textId = useId();
	const [open, setOpen] = useState(false);
	const [loading, setLoading] = useState(false);
	const [full, setFull] = useState<{ of: string; text: string } | null>(null);
	const id = postId(story);
	const start = story.subjects.join(', ');
	const cut = start.length > CUT_FROM && start.endsWith('…');
	const text = open && full?.of === start ? full.text : start;
	const [thing] = pictured ? storyThings(story) : [];

	/** The start page brings only the beginning of a long post; the rest is read when asked for. */
	async function showMore() {
		if (loading) return;
		if (open || full?.of === start) return setOpen(!open);
		setLoading(true);
		const list = await apiFetch<{ announcements: Array<{ id: string; content: string }> }>(
			`/api/wg/${encodeURIComponent(wg.shareCode)}/announcements`,
			{ memberId: identity.memberId },
		);
		setLoading(false);
		const post = list.ok && list.data.announcements.find((entry) => entry.id === id);
		// Without a connection the pinboard still has what it showed last.
		if (!post) return router.push(story.href ?? '');
		setFull({ of: start, text: post.content });
		setOpen(true);
	}

	const words = (
		<div
			className={cn(
				// Lies above the link that covers the whole post, and lets taps through to it.
				'pointer-events-none relative z-1 break-words whitespace-pre-line',
				pictured
					? 'story-note w-[94%] px-[20px] pt-6 font-bold text-[#17181a] shadow-float @max-[14.5rem]:w-full @max-[14.5rem]:hyphens-auto @max-[14.5rem]:[--tape:5rem] dark:brightness-90'
					: 'leading-snug text-pretty',
				pictured && (thing && !cut ? 'pb-13' : 'pb-6'),
				// The longer the slip, the further a turn moves its lower edge.
				pictured && (cut ? '-rotate-1' : '-rotate-2'),
				!pictured && (start.length > 60 ? 'text-lg font-medium' : 'text-2xl font-bold'),
			)}
			style={pictured ? noteSize(text, true) : undefined}
		>
			<span id={textId}>
				<MarkedTimes>{text}</MarkedTimes>
			</span>
			{cut && (
				<button
					type="button"
					aria-expanded={open}
					aria-busy={loading}
					onClick={() => void showMore()}
					// Two lines of the paper high, so that the words stand on a line like the text above.
					className="pointer-events-auto -mb-2 block rounded-md pt-[1lh] text-left whitespace-nowrap underline underline-offset-4 outline-none focus-visible:ring-3 focus-visible:ring-ring aria-busy:opacity-60"
				>
					<span className="font-semibold text-[0.9em]">{open ? t('showLess') : tFeed('more')}</span>
				</button>
			)}
		</div>
	);
	return (
		<div
			className={cn(
				'relative motion-safe:transition-transform motion-safe:duration-150 motion-safe:has-[a:active]:scale-[0.98]',
				pictured && cn(ground, '-mx-5 w-auto flex-col bg-post-note px-[16px] pt-8 pb-5'),
			)}
		>
			{words}
			{thing && (
				// Next to the button at the end of a long text there is room for more of it.
				<span
					aria-hidden
					className={cn(
						'pointer-events-none relative z-1 -mr-1 self-end',
						cut ? '-mt-16' : '-mt-13',
					)}
				>
					<ThingPhoto thing={thing} box={134} className="rotate-6 thing-shadow" />
				</span>
			)}
			{story.href && (
				<Link
					href={story.href}
					aria-labelledby={textId}
					className="absolute inset-0 rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-ring focus-visible:ring-inset"
				/>
			)}
		</div>
	);
}
