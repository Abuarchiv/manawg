'use client';

import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import { MemberAvatar } from '@/components/wg/MemberAvatar';
import { useWg } from '@/components/wg/WgContextProvider';
import type { Story } from '@/composition/stories';
import { formatEuroCents } from '@/core/utils/money';
import { listFormat } from '@/shared/i18n/intl';
import type { Locale } from '@/shared/i18n/locale';
import { type MessageKey, useMessage } from '@/shared/i18n/message';
import type { Replies } from '../_hooks/use-replies';
import { FeedAnswers, ReplyRow } from './FeedReply';
import { FeedTile } from './FeedTile';
import { NotePost } from './NotePost';
import { storyThings } from './story-things';

const GROUNDS: Record<Story['kind'], string> = {
	chore: 'bg-post-chore',
	expense: 'bg-post-expense',
	shopping: 'bg-post-shopping',
	announcement: 'bg-post-note',
};

/** One entry of the flat, always in the same three lines: who, what, and when with the answer. */
export function FeedPost({ story, replies }: { story: Story; replies: Replies }) {
	const t = useTranslations('home.stories');
	const message = useMessage();
	const locale = useLocale() as Locale;
	const { identity } = useWg();
	const isMe = story.memberId === identity.memberId;
	const things = storyThings(story).slice(0, 2);
	const did = story.kind === 'announcement' ? (story.postKind ?? 'info') : story.kind;
	const what = listFormat(locale).format(story.subjects);
	return (
		// Its width in rem tells an enlarged text (below 14rem) from a small phone (17.5rem and more).
		<article className="@container min-w-0">
			<div className="flex gap-3">
				<MemberAvatar
					name={story.memberName}
					size={40}
					className="mt-0.5 @max-[14rem]:hidden"
					aria-hidden
				/>
				<div className="flex min-w-0 flex-1 flex-col">
					<div className="relative flex min-w-0 gap-3 motion-safe:transition-transform motion-safe:duration-150 motion-safe:has-[a:active]:scale-[0.98]">
						<div className="min-w-0 flex-1">
							<h3 className="text-meta leading-tight font-normal break-words text-muted-foreground">
								<b className="font-semibold text-foreground">
									{isMe ? t('you') : story.memberName}
								</b>{' '}
								{message({
									key: `home.feed.did.${did}` as MessageKey,
									values: { self: isMe ? 'yes' : 'no' },
								})}
							</h3>
							{story.kind === 'announcement' ? (
								<NotePost story={story} />
							) : (
								<p className="mt-0.5 flex flex-wrap gap-x-2 text-body leading-snug font-semibold">
									<span className="line-clamp-2 min-w-0 break-words hyphens-auto">
										{story.href ? (
											<Link
												href={story.href}
												className="outline-none after:absolute after:-inset-1 after:rounded-xl focus-visible:after:ring-3 focus-visible:after:ring-ring"
											>
												{what}
											</Link>
										) : (
											what
										)}
									</span>
									{story.amountCents !== undefined && (
										<span className="whitespace-nowrap">
											{formatEuroCents(story.amountCents, story.currency ?? 'EUR', { locale })}
										</span>
									)}
								</p>
							)}
							<ReplyRow story={story} isMe={isMe} replies={replies} />
						</div>
						{things.length > 0 && (
							<FeedTile
								things={things}
								ground={GROUNDS[story.kind]}
								done={story.kind === 'chore'}
								className="@max-[14rem]:hidden"
							/>
						)}
					</div>
					<FeedAnswers story={story} replies={replies} />
				</div>
			</div>
		</article>
	);
}
