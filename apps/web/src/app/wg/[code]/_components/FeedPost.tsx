'use client';

import { Check, MessageCircle } from 'lucide-react';
import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import { type CSSProperties, useState } from 'react';
import { ThingPhoto } from '@/components/ui/thing';
import { MemberAvatar } from '@/components/wg/MemberAvatar';
import type { Story } from '@/composition/stories';
import { formatEuroCents } from '@/core/utils/money';
import { relativeTimeMessage } from '@/core/utils/time';
import type { Locale } from '@/shared/i18n/locale';
import { useMessage } from '@/shared/i18n/message';
import { cn } from '@/shared/lib/cn';
import type { Thing } from '@/shared/things';
import { StoryReply } from './StoryReply';
import { posterStyle, storyThings } from './story-things';

const pressable =
	'outline-none focus-visible:ring-3 focus-visible:ring-ring motion-safe:transition-transform motion-safe:duration-150 motion-safe:active:scale-[0.98]';
const action =
	'relative flex min-h-11 items-center gap-2 rounded-full text-sm font-semibold outline-none focus-visible:ring-3 focus-visible:ring-ring active:text-muted-foreground';

/** Up to three things from the right edge inwards, the first one in front. */
function Things({ things }: { things: Thing[] }) {
	const several = things.length > 1;
	return (
		<span aria-hidden className="pointer-events-none absolute inset-y-0 right-0 w-1/2">
			{things.slice(0, 3).map((thing, index) => (
				<span
					key={thing}
					className={cn(
						'absolute drop-shadow-[0_0.75rem_0.75rem_rgb(0_0_0/0.2)]',
						several
							? [
									'right-3 bottom-2 z-2 rotate-3',
									'top-2 right-16 -rotate-8',
									'top-6 -right-6 rotate-12',
								][index]
							: 'top-1/2 -right-5 -translate-y-1/2 rotate-3',
					)}
				>
					<ThingPhoto thing={thing} box={several ? 140 : 240} />
				</span>
			))}
		</span>
	);
}

/** Short words get as large as a headline; the longest word always fits next to the photo. */
function titleSize(title: string, pictured: boolean): CSSProperties {
	const longest = Math.max(...title.split(/\s+/).map((word) => word.length));
	const most =
		title.length <= 7 ? 3.5 : title.length <= 24 ? 2.25 : title.length <= 60 ? 1.5 : 1.25;
	return {
		fontSize: `max(1.0625rem, min(${most}rem, ${Math.round((pictured ? 98 : 150) / longest)}cqw))`,
		lineHeight: most > 2 ? 0.95 : 1.15,
		letterSpacing: most > 2 ? '-0.045em' : '-0.02em',
	};
}

/** The coloured picture of a post: words on the left, the thing on the right, cut by the edge. */
function Poster({ story, things }: { story: Story; things: Thing[] }) {
	const locale = useLocale() as Locale;
	const t = useTranslations('home.stories');
	const title = story.subjects.join(', ');
	const { kind } = story;
	const pictured = things.length > 0;
	const amount = formatEuroCents(story.amountCents ?? 0, story.currency ?? 'EUR', { locale });
	return (
		<span
			className={cn(
				'@container relative isolate flex w-full overflow-hidden rounded-3xl p-5',
				pictured && 'min-h-56',
				kind === 'announcement' ? 'items-start' : 'items-end',
			)}
			style={posterStyle(kind)}
		>
			{pictured && <Things things={things} />}
			<span
				className={cn(
					'relative z-3 flex min-w-0 flex-col gap-1.5',
					pictured ? 'w-[60%]' : 'w-full',
				)}
			>
				{(kind === 'chore' || kind === 'shopping') && (
					<span className="flex items-center gap-1.5 text-sm font-semibold">
						<Check className="size-4.5" strokeWidth={3} aria-hidden />
						{t(`kind.${kind}`)}
					</span>
				)}
				<span
					className={cn(
						'font-extrabold [overflow-wrap:anywhere]',
						kind === 'expense'
							? 'line-clamp-2 text-lg leading-tight font-bold'
							: 'line-clamp-8 pb-[0.12em]',
					)}
					style={kind === 'expense' ? undefined : titleSize(title, pictured)}
				>
					{title}
				</span>
				{kind === 'expense' && (
					<span
						className="leading-none font-extrabold tracking-[-0.05em] whitespace-nowrap"
						style={{ fontSize: `min(3.25rem, ${Math.round(115 / amount.length)}cqw)` }}
					>
						{amount}
					</span>
				)}
			</span>
		</span>
	);
}

/** One entry of the flat as a post: who, what as a large picture, and an answer below it. */
export function FeedPost({ story, isMe }: { story: Story; isMe: boolean }) {
	const t = useTranslations('home.feed');
	const tStories = useTranslations('home.stories');
	const locale = useLocale() as Locale;
	const message = useMessage();
	const [replying, setReplying] = useState(false);
	const { kind, href, comments = 0 } = story;
	const name = isMe ? tStories('you') : story.memberName;
	const poster = <Poster story={story} things={storyThings(story)} />;
	return (
		<article className="flex flex-col gap-3 py-5">
			<header className="flex items-center gap-3">
				<MemberAvatar name={story.memberName} size={44} />
				<div className="min-w-0 flex-1">
					<h3 className="truncate text-body font-bold">{name}</h3>
					<p className="text-meta text-muted-foreground">{t(`kind.${kind}`)}</p>
				</div>
				<time dateTime={story.timestamp} className="shrink-0 text-meta text-muted-foreground">
					{message(relativeTimeMessage(story.timestamp, Date.now(), locale))}
				</time>
			</header>
			{href ? (
				<Link href={href} className={cn('flex rounded-3xl', pressable)}>
					{poster}
				</Link>
			) : (
				poster
			)}
			{kind === 'announcement' && href ? (
				<Link href={href} className={cn(action, 'self-start')}>
					<MessageCircle className="size-5.5" aria-hidden />
					{t('comments', { count: comments })}
				</Link>
			) : isMe ? null : replying ? (
				<StoryReply
					person={{ memberId: story.memberId, name: story.memberName }}
					story={story}
					onSent={() => setReplying(false)}
				/>
			) : (
				<button
					type="button"
					className={cn(action, 'self-start')}
					onClick={() => setReplying(true)}
				>
					<MessageCircle className="size-5.5" aria-hidden />
					{tStories('replyPlaceholder')}
				</button>
			)}
		</article>
	);
}
