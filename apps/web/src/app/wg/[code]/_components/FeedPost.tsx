'use client';

import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import { ThingPhoto } from '@/components/ui/thing';
import { MemberAvatar } from '@/components/wg/MemberAvatar';
import { useWg } from '@/components/wg/WgContextProvider';
import type { Story } from '@/composition/stories';
import { formatEuroCents } from '@/core/utils/money';
import { listFormat } from '@/shared/i18n/intl';
import type { Locale } from '@/shared/i18n/locale';
import { type MessageKey, useMessage } from '@/shared/i18n/message';
import { cn } from '@/shared/lib/cn';
import type { Replies } from '../_hooks/use-replies';
import { FeedAnswers, ReplyRow } from './FeedReply';
import { posterStyle, storyThings } from './story-things';
import { When } from './When';

const PANEL =
	'relative isolate mt-2 flex min-h-30 items-center overflow-hidden rounded-2xl pl-4 outline-none focus-visible:ring-3 focus-visible:ring-ring motion-safe:transition-transform motion-safe:duration-150 motion-safe:active:scale-[0.98]';

/** What somebody did, as a post: the person, a picture in their colour, and the way to answer. */
export function FeedPost({ story, replies }: { story: Story; replies: Replies }) {
	const t = useTranslations('home.stories');
	const message = useMessage();
	const locale = useLocale() as Locale;
	const { identity } = useWg();
	const isMe = story.memberId === identity.memberId;
	const things = storyThings(story).slice(0, 3);
	const words = (
		<>
			<span className="flex min-w-0 flex-1 flex-col gap-0.5 py-4">
				<span className="line-clamp-3 text-lg leading-tight font-cut break-words hyphens-auto">
					{listFormat(locale).format(story.subjects)}
				</span>
				{story.amountCents !== undefined && (
					<span className="text-body font-semibold whitespace-nowrap">
						{formatEuroCents(story.amountCents, story.currency ?? 'EUR', { locale })}
					</span>
				)}
			</span>
			<span
				aria-hidden
				className="flex w-[44%] shrink-0 items-center justify-center self-stretch @max-[11rem]:hidden"
			>
				{things.map((thing, index) => (
					<ThingPhoto
						key={thing}
						thing={thing}
						box={things.length > 1 ? 84 : 112}
						className={cn('thing-shadow', index > 0 && '-ml-5', things.length === 1 && 'rotate-6')}
					/>
				))}
			</span>
		</>
	);
	return (
		// Its width in rem tells an enlarged text (below 14rem) from a small phone (17.5rem and more).
		<article className="@container flex min-w-0 gap-3 px-5 pt-3 pb-1">
			<MemberAvatar name={story.memberName} size={48} className="@max-[14rem]:hidden" />
			<div className="@container flex min-w-0 flex-1 flex-col">
				<h3 className="text-body leading-tight font-normal break-words">
					<b className="font-semibold">{isMe ? t('you') : story.memberName}</b>{' '}
					<span className="text-meta text-muted-foreground">
						{message({
							key: `home.feed.did.${story.kind}` as MessageKey,
							values: { self: isMe ? 'yes' : 'no' },
						})}
						, <When timestamp={story.timestamp} />
					</span>
				</h3>
				{story.href ? (
					<Link href={story.href} className={PANEL} style={posterStyle(story.memberName)}>
						{words}
					</Link>
				) : (
					<div className={PANEL} style={posterStyle(story.memberName)}>
						{words}
					</div>
				)}
				{!isMe && <ReplyRow story={story} replies={replies} />}
				<FeedAnswers story={story} replies={replies} />
			</div>
		</article>
	);
}
