'use client';

import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import type { ComponentProps } from 'react';
import { PersonThing } from '@/components/wg/PersonThing';
import { useWg } from '@/components/wg/WgContextProvider';
import type { Story } from '@/composition/stories';
import { formatMoney, normalizeCurrency } from '@/core/utils/money';
import { listFormat } from '@/shared/i18n/intl';
import type { Locale } from '@/shared/i18n/locale';
import { type MessageKey, useMessage } from '@/shared/i18n/message';
import { cn } from '@/shared/lib/cn';
import type { Replies } from '../_hooks/use-replies';
import { FeedAnswers, ReplyRow } from './FeedReply';
import { storyThings } from './story-things';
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

/** What somebody did, as a row like everywhere else. */
export function FeedPost({ story, replies }: { story: Story; replies: Replies }) {
	const t = useTranslations('home.stories');
	const message = useMessage();
	const locale = useLocale() as Locale;
	const { identity } = useWg();
	const isMe = story.memberId === identity.memberId;
	const did = message({
		key: `home.feed.did.${story.kind}` as MessageKey,
		values: { self: isMe ? 'yes' : 'no' },
	});
	return (
		<article className="@container flex min-w-0 flex-col px-5 py-1">
			<div className="flex min-w-0 items-center gap-1">
				<Tap href={story.href} className="min-h-12 flex-1 items-center gap-3 rounded-xl">
					<PersonThing
						things={storyThings(story, locale)}
						name={story.memberName}
						className="@max-[14rem]:hidden"
					/>
					<div className="flex min-w-0 flex-1 flex-col">
						<h3 className="flex min-w-0 flex-wrap items-baseline justify-between gap-x-3 text-body leading-snug font-semibold">
							<span className="line-clamp-2 min-w-0 break-words hyphens-auto">
								{listFormat(locale).format(story.subjects)}
							</span>
							{story.amountCents !== undefined && (
								<span className="whitespace-nowrap">
									{formatMoney(story.amountCents, normalizeCurrency(story.currency), { locale })}
								</span>
							)}
						</h3>
						<p className="text-meta break-words text-muted-foreground">
							{isMe ? t('you') : story.memberName} {did}, <When timestamp={story.timestamp} />
						</p>
					</div>
				</Tap>
				{!isMe && <ReplyRow story={story} replies={replies} />}
			</div>
			<div className="pl-13 @max-[14rem]:pl-0">
				<FeedAnswers story={story} replies={replies} />
			</div>
		</article>
	);
}
