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

const TAP =
	'relative isolate flex min-w-0 outline-none focus-visible:ring-3 focus-visible:ring-ring motion-safe:transition-transform motion-safe:duration-150 motion-safe:active:scale-[0.98]';

/** What cost money stands on the colour of who paid, the thing looks out over its top edge. */
const PANEL = 'mt-6 items-center min-h-30 rounded-2xl pl-4';

/** What somebody did, as a post. Chores and shopping are a line with the thing, an expense a picture. */
export function FeedPost({ story, replies }: { story: Story; replies: Replies }) {
	const t = useTranslations('home.stories');
	const message = useMessage();
	const locale = useLocale() as Locale;
	const { identity } = useWg();
	const isMe = story.memberId === identity.memberId;
	const things = storyThings(story).slice(0, 2);
	const paid = story.amountCents !== undefined;
	const words = (
		<>
			<span className={cn('flex min-w-0 flex-1 flex-col', paid && 'gap-0.5 py-4')}>
				<span
					className={cn(
						'line-clamp-3 text-body leading-snug font-semibold break-words hyphens-auto',
					)}
				>
					{listFormat(locale).format(story.subjects)}
				</span>
				{story.amountCents !== undefined && (
					<span className="text-2xl leading-tight font-cut whitespace-nowrap">
						{formatEuroCents(story.amountCents, story.currency ?? 'EUR', { locale })}
					</span>
				)}
			</span>
			<span
				aria-hidden
				className={cn(
					'flex shrink-0 items-center justify-center @max-[11rem]:hidden',
					paid ? '-mt-8 w-[48%] self-stretch pr-2' : cn('-mt-6', !isMe && '-mb-4'),
				)}
			>
				{things.map((thing, index) => (
					<ThingPhoto
						key={thing}
						thing={thing}
						box={paid ? 148 : things.length > 1 ? 52 : 72}
						className={cn(
							'thing-shadow origin-bottom @max-[16rem]:scale-80',
							index > 0 && '-ml-5',
							paid && 'rotate-6',
						)}
					/>
				))}
			</span>
		</>
	);
	return (
		// Its width in rem tells an enlarged text (below 14rem) from a small phone (17.5rem and more).
		<article className="@container flex min-w-0 gap-3 px-5 pt-3 pb-2">
			<MemberAvatar name={story.memberName} size={48} className="@max-[14rem]:hidden" />
			<div className="@container flex min-w-0 flex-1 flex-col">
				<h3
					className={cn(
						'text-body leading-tight font-normal break-words',
						// The thing of a line stands beside both of its lines.
						!paid && 'pr-22 @max-[11rem]:pr-0',
					)}
				>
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
					<Link
						href={story.href}
						className={cn(TAP, paid && PANEL)}
						style={paid ? posterStyle(story.memberName) : undefined}
					>
						{words}
					</Link>
				) : (
					<div
						className={cn(TAP, paid && PANEL)}
						style={paid ? posterStyle(story.memberName) : undefined}
					>
						{words}
					</div>
				)}
				{!isMe && <ReplyRow story={story} replies={replies} />}
				<FeedAnswers story={story} replies={replies} />
			</div>
		</article>
	);
}
