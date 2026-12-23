'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { useMemo } from 'react';
import { buttonVariants } from '@/components/ui/button';
import { CheckIcon } from '@/components/ui/icons';
import { SectionHead } from '@/components/wg/SectionHead';
import { useWg } from '@/components/wg/WgContextProvider';
import { groupTrips, type Story } from '@/composition/stories';
import { cn } from '@/shared/lib/cn';
import type { Replies } from '../_hooks/use-replies';
import { FeedPost } from './FeedPost';

const POSTS_VISIBLE = 8;

interface WgFeedProps {
	wgBaseHref: string;
	/** Newest first, without the entry that already opened the page. */
	told: Story[];
	/** Server time of the last visit in ms; `null` without a marker, `undefined` until it was read. */
	lastSeen: number | null | undefined;
	replies: Replies;
}

/** What the flat did lately, as posts; a line marks where the last visit ended. */
export function WgFeed({ wgBaseHref, told, lastSeen, replies }: WgFeedProps) {
	const t = useTranslations('home.feed');
	const { identity } = useWg();
	const [fresh, known] = useMemo(() => {
		const posts = told.slice(0, POSTS_VISIBLE);
		// Only time decides what is known: an own entry may be newer than posts nobody has read.
		const older = lastSeen ? posts.findIndex((post) => Date.parse(post.timestamp) <= lastSeen) : -1;
		// Own entries alone are no news, so they get no line.
		const news = posts.slice(0, older).some((post) => post.memberId !== identity.memberId);
		const seen = news ? older : -1;
		return seen < 1
			? [groupTrips(posts), []]
			: [groupTrips(posts.slice(0, seen)), groupTrips(posts.slice(seen))];
	}, [told, lastSeen, identity.memberId]);
	if (told.length === 0) return null;
	const list = (blocks: Story[][]) =>
		blocks.map((stories, index) => (
			<FeedPost
				key={`${stories[0]?.memberId}:${stories[0]?.timestamp}`}
				stories={stories}
				replies={replies}
				plain={blocks[index - 1]?.[0]?.kind === 'chore'}
			/>
		));
	return (
		<section aria-labelledby="wg-now-heading" className="flex min-w-0 flex-col gap-7">
			<SectionHead id="wg-now-heading" href={`${wgBaseHref}/activity`} action={t('all')}>
				{t('heading')}
			</SectionHead>
			{list(fresh)}
			{known.length > 0 && (
				<p className="flex items-center gap-3 text-sm font-semibold before:h-px before:flex-1 before:bg-border after:h-px after:flex-1 after:bg-border">
					<span className="flex items-center gap-2">
						<span className="flex size-6 items-center justify-center rounded-full bg-yellow text-on-yellow">
							<CheckIcon className="size-4" strokeWidth={3} aria-hidden />
						</span>
						{t('caughtUp')}
					</span>
				</p>
			)}
			{list(known)}
			<Link
				href={`${wgBaseHref}/activity`}
				className={cn(buttonVariants({ variant: 'secondary' }), 'w-full')}
			>
				{t('older')}
			</Link>
		</section>
	);
}
