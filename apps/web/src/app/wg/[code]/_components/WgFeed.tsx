'use client';

import { Check } from 'lucide-react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { Fragment, useMemo } from 'react';
import { buttonVariants } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { SectionHead } from '@/components/wg/SectionHead';
import { useWg } from '@/components/wg/WgContextProvider';
import type { DashboardData } from '@/composition/dashboard-data';
import { tellActivity } from '@/composition/stories';
import { cn } from '@/shared/lib/cn';
import { FeedPost } from './FeedPost';

const POSTS_VISIBLE = 8;

interface WgFeedProps {
	wgBaseHref: string;
	activity: DashboardData['activity'] | undefined;
	failed: boolean;
	/** Server time of the last visit in ms; `null` without a marker, `undefined` until it was read. */
	lastSeen: number | null | undefined;
}

/** What the flat did lately, as posts; a line marks where the last visit ended. */
export function WgFeed({ wgBaseHref, activity, failed, lastSeen }: WgFeedProps) {
	const t = useTranslations('home.feed');
	const { identity } = useWg();
	const posts = useMemo(() => tellActivity(activity ?? []).slice(0, POSTS_VISIBLE), [activity]);
	const known = lastSeen
		? posts.findIndex(
				(post) => post.memberId === identity.memberId || Date.parse(post.timestamp) <= lastSeen,
			)
		: -1;
	if (activity && posts.length === 0) return null;
	return (
		<section aria-labelledby="wg-now-heading" className="flex min-w-0 flex-col">
			<SectionHead id="wg-now-heading" href={`${wgBaseHref}/activity`} action={t('all')}>
				{t('heading')}
			</SectionHead>
			{!activity ? (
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
					{posts.map((post, index) => (
						<Fragment key={`${post.kind}:${post.memberId}:${post.timestamp}`}>
							{index === known && index > 0 && (
								<p className="flex items-center justify-center gap-2 py-3 text-sm font-semibold">
									<span className="flex size-6 items-center justify-center rounded-full bg-yellow text-on-yellow">
										<Check className="size-4" strokeWidth={3} aria-hidden />
									</span>
									{t('caughtUp')}
								</p>
							)}
							<FeedPost story={post} isMe={post.memberId === identity.memberId} />
						</Fragment>
					))}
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
