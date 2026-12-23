'use client';

import { Check } from 'lucide-react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { useMemo } from 'react';
import { buttonVariants } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { SectionHead } from '@/components/wg/SectionHead';
import { useWg } from '@/components/wg/WgContextProvider';
import { groupTrips, type Story } from '@/composition/stories';
import { cn } from '@/shared/lib/cn';
import { FeedPost } from './FeedPost';

const POSTS_VISIBLE = 8;

interface WgFeedProps {
	wgBaseHref: string;
	/** Newest first, without the entry that already opened the page. */
	told: Story[] | undefined;
	failed: boolean;
	/** Server time of the last visit in ms; `null` without a marker, `undefined` until it was read. */
	lastSeen: number | null | undefined;
}

/** What the flat did lately, as posts; a line marks where the last visit ended. */
export function WgFeed({ wgBaseHref, told, failed, lastSeen }: WgFeedProps) {
	const t = useTranslations('home.feed');
	const { identity } = useWg();
	const [fresh, known] = useMemo(() => {
		const posts = (told ?? []).slice(0, POSTS_VISIBLE);
		const seen = lastSeen
			? posts.findIndex(
					(post) => post.memberId === identity.memberId || Date.parse(post.timestamp) <= lastSeen,
				)
			: -1;
		return seen < 1
			? [groupTrips(posts), []]
			: [groupTrips(posts.slice(0, seen)), groupTrips(posts.slice(seen))];
	}, [told, lastSeen, identity.memberId]);
	if (told && told.length === 0) return null;
	const list = (blocks: Story[][]) =>
		blocks.map((stories, index) => (
			<FeedPost
				key={`${stories[0]?.memberId}:${stories[0]?.timestamp}`}
				stories={stories}
				plain={blocks[index - 1]?.[0]?.kind === 'chore'}
			/>
		));
	return (
		<section aria-labelledby="wg-now-heading" className="flex min-w-0 flex-col gap-7">
			<SectionHead id="wg-now-heading" href={`${wgBaseHref}/activity`} action={t('all')}>
				{t('heading')}
			</SectionHead>
			{!told ? (
				failed ? (
					<p className="text-muted-foreground">{t('failed')}</p>
				) : (
					<div className="flex flex-col gap-3 py-5" aria-label={t('loading')} role="status">
						<Skeleton className="h-11 w-1/2" />
						<Skeleton className="h-52 w-full rounded-3xl" />
					</div>
				)
			) : (
				<>
					{list(fresh)}
					{known.length > 0 && (
						<p className="flex items-center gap-3 text-sm font-semibold before:h-px before:flex-1 before:bg-border after:h-px after:flex-1 after:bg-border">
							<span className="flex items-center gap-2">
								<span className="flex size-6 items-center justify-center rounded-full bg-yellow text-on-yellow">
									<Check className="size-4" strokeWidth={3} aria-hidden />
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
				</>
			)}
		</section>
	);
}
