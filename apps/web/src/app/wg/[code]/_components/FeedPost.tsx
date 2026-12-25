'use client';

import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import type { ComponentProps } from 'react';
import { ThingPhoto } from '@/components/ui/thing';
import { MemberAvatar } from '@/components/wg/MemberAvatar';
import { PersonThing } from '@/components/wg/PersonThing';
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

/** The place a story leads to; some have none. */
function Tap({ href, ...props }: { href: string | undefined } & ComponentProps<'div'>) {
	return href ? (
		<Link href={href} className={cn(TAP, props.className)} style={props.style}>
			{props.children}
		</Link>
	) : (
		<div {...props} className={cn(TAP, props.className)} />
	);
}

/**
 * What somebody did, between the posts. A chore or a purchase is a row like everywhere else, an
 * expense a picture on the colour of who paid, with the thing looking out over its top edge.
 */
export function FeedPost({ story, replies }: { story: Story; replies: Replies }) {
	const t = useTranslations('home.stories');
	const message = useMessage();
	const locale = useLocale() as Locale;
	const { identity } = useWg();
	const isMe = story.memberId === identity.memberId;
	const things = storyThings(story, locale).slice(0, 2);
	const title = listFormat(locale).format(story.subjects);
	const did = message({
		key: `home.feed.did.${story.kind}` as MessageKey,
		values: { self: isMe ? 'yes' : 'no' },
	});
	const name = isMe ? t('you') : story.memberName;
	const reply = !isMe && <ReplyRow story={story} replies={replies} />;

	if (story.amountCents === undefined)
		return (
			<article className="@container flex min-w-0 flex-col px-5 py-1">
				<div className="flex min-w-0 items-center gap-1">
					<Tap href={story.href} className="min-h-14 flex-1 items-center gap-3 rounded-xl">
						<PersonThing things={things} name={story.memberName} className="@max-[14rem]:hidden" />
						<div className="flex min-w-0 flex-1 flex-col">
							<h3 className="line-clamp-2 text-body leading-snug font-semibold break-words hyphens-auto">
								{title}
							</h3>
							<p className="text-meta break-words text-muted-foreground">
								{name} {did}, <When timestamp={story.timestamp} />
							</p>
						</div>
					</Tap>
					{reply}
				</div>
				<div className="pl-15 @max-[14rem]:pl-0">
					<FeedAnswers story={story} replies={replies} />
				</div>
			</article>
		);

	return (
		// Its width in rem tells an enlarged text (below 14rem) from a small phone (17.5rem and more).
		<article className="@container flex min-w-0 gap-3 px-5 pt-3 pb-3">
			<MemberAvatar name={story.memberName} size={48} className="@max-[14rem]:hidden" />
			<div className="@container flex min-w-0 flex-1 flex-col">
				<div className="flex min-h-11 min-w-0 items-center justify-between gap-1">
					<h3 className="min-w-0 text-body leading-tight font-normal break-words">
						<b className="font-semibold">{name}</b>{' '}
						<span className="text-meta text-muted-foreground">
							{did}, <When timestamp={story.timestamp} />
						</span>
					</h3>
					{reply}
				</div>
				<Tap
					href={story.href}
					className="mt-4 min-h-30 items-center rounded-2xl pl-4"
					style={posterStyle(story.memberName)}
				>
					<span className="flex min-w-0 flex-1 flex-col gap-0.5 py-4">
						<span className="line-clamp-3 text-body leading-snug font-semibold break-words hyphens-auto">
							{title}
						</span>
						<span className="text-2xl leading-tight font-cut whitespace-nowrap">
							{formatEuroCents(story.amountCents, story.currency ?? 'EUR', { locale })}
						</span>
					</span>
					<span
						aria-hidden
						className="-mt-8 flex w-[48%] shrink-0 items-center justify-center self-stretch pr-2 @max-[11rem]:hidden"
					>
						{things.map((thing, index) => (
							<ThingPhoto
								key={thing}
								thing={thing}
								box={132}
								className={cn(
									'thing-shadow origin-bottom rotate-6 @max-[16rem]:scale-80',
									index > 0 && '-ml-5',
								)}
							/>
						))}
					</span>
				</Tap>
				<FeedAnswers story={story} replies={replies} />
			</div>
		</article>
	);
}
