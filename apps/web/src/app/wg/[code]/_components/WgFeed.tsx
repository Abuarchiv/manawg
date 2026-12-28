'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { Fragment } from 'react';
import { buttonVariants } from '@/components/ui/button';
import { CheckIcon } from '@/components/ui/icons';
import { CreateMenu } from '@/components/wg/CreateMenu';
import { Fold } from '@/components/wg/Fold';
import { useWg } from '@/components/wg/WgContextProvider';
import type { Story } from '@/composition/stories';
import { Board } from '@/features/announcements/components/Board';
import { cn } from '@/shared/lib/cn';
import { usePageMemory } from '@/shared/lib/use-page-memory';
import type { Replies } from '../_hooks/use-replies';
import { FeedPost } from './FeedPost';

const STORIES_VISIBLE = 10;
/** So few entries stay in sight. */
const ALWAYS_SHOWN = 3;

interface WgFeedProps {
	wgBaseHref: string;
	/** Newest first. */
	told: Story[];
	/** Server time of the last visit in ms; `null` without a marker, `undefined` until it was read. */
	lastSeen: number | null | undefined;
	replies: Replies;
}

/** The posts, which wait for an answer, and behind one row what somebody did, paid or bought. */
export function WgFeed({ wgBaseHref, told, lastSeen, replies }: WgFeedProps) {
	const t = useTranslations('home.feed');
	const tNav = useTranslations('shell.nav');
	const tNew = useTranslations('shell.create');
	const { identity } = useWg();
	const [open, setOpen] = usePageMemory('homeHistory', false);
	const deeds = told.filter((story) => story.kind !== 'announcement').slice(0, STORIES_VISIBLE);
	const isNew = (story: Story) => Boolean(lastSeen && Date.parse(story.timestamp) > lastSeen);
	// Own entries are no news.
	const news = deeds.filter((story) => isNew(story) && story.memberId !== identity.memberId).length;
	// Where the last visit ended; without older entries there is nothing to divide.
	const known = news > 0 ? deeds.findIndex((story) => !isNew(story)) : -1;
	return (
		<section aria-labelledby="pinboard-heading" className="flex min-w-0 flex-col gap-3">
			<Board
				action={(open, draft) => (
					<CreateMenu
						label={tNew('label')}
						choices={[
							{ thing: 'books', label: tNew('post'), onSelect: open },
							{ thing: 'piggy', label: tNew('expense'), href: `${wgBaseHref}/expenses?new=1` },
							{ thing: 'spray', label: tNew('chore'), href: `${wgBaseHref}/chores?new=chore` },
							{ thing: 'gift', label: tNew('event'), href: `${wgBaseHref}/chores?new=event` },
						]}
					>
						{draft}
					</CreateMenu>
				)}
			/>
			{deeds.length > 0 && (
				<Fold
					title={tNav('activity')}
					aside={news > 0 && t('news', { count: news })}
					folds={deeds.length > ALWAYS_SHOWN}
					open={open || undefined}
					onOpenChange={setOpen}
				>
					<ul className="-mx-5 flex flex-col">
						{deeds.map((story, index) => (
							<Fragment key={`${story.memberId}:${story.timestamp}`}>
								{index === known && (
									<li className="flex items-center gap-3 px-5 py-3 text-sm font-semibold before:h-px before:flex-1 before:bg-border after:h-px after:flex-1 after:bg-border">
										<span className="flex items-center gap-2">
											<span className="flex size-5 items-center justify-center rounded-full bg-brand text-on-brand">
												<CheckIcon className="size-3" strokeWidth={3} aria-hidden />
											</span>
											{t('caughtUp')}
										</span>
									</li>
								)}
								<li>
									<FeedPost story={story} replies={replies} />
								</li>
							</Fragment>
						))}
					</ul>
					<Link
						href={`${wgBaseHref}/activity`}
						className={cn(buttonVariants({ variant: 'secondary' }), 'mt-2 w-full')}
					>
						{t('older')}
					</Link>
				</Fold>
			)}
		</section>
	);
}
