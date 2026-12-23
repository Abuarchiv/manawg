'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useId, useState } from 'react';
import { useWg } from '@/components/wg/WgContextProvider';
import type { Story } from '@/composition/stories';
import { apiFetch } from '@/core/infra/api-client';
import { postId } from '../_hooks/use-replies';
import { MarkedTimes } from './MarkedTimes';

/** Shorter texts are never cut, so three dots at their end were written by hand. */
const CUT_FROM = 90;

/** The words of a post; a long text opens where it is. */
export function NotePost({ story }: { story: Story }) {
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

	return (
		<div className="mt-0.5">
			{/* Lies above the link that covers the whole post, and lets taps through to it. */}
			<div className="pointer-events-none relative z-1 text-body leading-snug font-semibold break-words whitespace-pre-line hyphens-auto">
				<span id={textId}>
					<MarkedTimes>{text}</MarkedTimes>
				</span>
				{cut && (
					<button
						type="button"
						aria-expanded={open}
						aria-busy={loading}
						onClick={() => void showMore()}
						className="pointer-events-auto relative block rounded-md text-left whitespace-nowrap text-muted-foreground outline-none after:absolute after:-inset-x-2 after:-inset-y-3 focus-visible:ring-3 focus-visible:ring-ring aria-busy:opacity-60"
					>
						{open ? t('showLess') : tFeed('more')}
					</button>
				)}
			</div>
			{story.href && (
				<Link
					href={story.href}
					aria-labelledby={textId}
					className="absolute -inset-1 rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring focus-visible:ring-inset"
				/>
			)}
		</div>
	);
}
