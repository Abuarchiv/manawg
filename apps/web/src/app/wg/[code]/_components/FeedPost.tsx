'use client';

import { MessageCircle } from 'lucide-react';
import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import { type ReactNode, useState } from 'react';
import { richArgument } from '@/components/entry/rich-argument';
import { Button, buttonVariants } from '@/components/ui/button';
import { ThingPhoto } from '@/components/ui/thing';
import { MemberAvatar } from '@/components/wg/MemberAvatar';
import { useWg } from '@/components/wg/WgContextProvider';
import type { Story } from '@/composition/stories';
import { relativeTimeMessage } from '@/core/utils/time';
import { listFormat } from '@/shared/i18n/intl';
import type { Locale } from '@/shared/i18n/locale';
import { type MessageKey, useMessage } from '@/shared/i18n/message';
import { cn } from '@/shared/lib/cn';
import type { Thing } from '@/shared/things';
import { ClothPicture, NotePicture, ReceiptPicture, titleSize } from './FeedPictures';
import { StoryReply } from './StoryReply';
import { storyThings } from './story-things';

const pressable =
	'outline-none focus-visible:ring-3 focus-visible:ring-ring motion-safe:transition-transform motion-safe:duration-150 motion-safe:active:scale-[0.98]';

function When({ timestamp, className }: { timestamp: string; className?: string }) {
	const locale = useLocale() as Locale;
	const message = useMessage();
	return (
		<time
			dateTime={timestamp}
			className={cn('shrink-0 text-meta text-muted-foreground', className)}
		>
			{message(relativeTimeMessage(timestamp, Date.now(), locale))}
		</time>
	);
}

/** "Mina paid", "You ask" */
function WhoDid({ story, isMe }: { story: Story; isMe: boolean }) {
	const t = useTranslations('home.stories');
	const message = useMessage();
	const did = story.kind === 'announcement' ? (story.postKind ?? 'info') : story.kind;
	return (
		<>
			<b className="font-bold">{isMe ? t('you') : story.memberName}</b>{' '}
			{message({
				key: `home.feed.did.${did}` as MessageKey,
				values: { self: isMe ? 'yes' : 'no' },
			})}
		</>
	);
}

function PostHead({ story, isMe }: { story: Story; isMe: boolean }) {
	return (
		<header className="flex items-center gap-3">
			<MemberAvatar name={story.memberName} size={40} />
			<h3 className="min-w-0 flex-1 text-body leading-tight font-normal">
				<WhoDid story={story} isMe={isMe} />
			</h3>
			<When timestamp={story.timestamp} />
		</header>
	);
}

function ReplyIcon({ story, onReply }: { story: Story; onReply: (story: Story) => void }) {
	const t = useTranslations('home.stories');
	return (
		<Button
			variant="secondary"
			size="icon"
			className="size-11 shrink-0"
			aria-label={t('replyLabel', { name: story.memberName })}
			onClick={() => onReply(story)}
		>
			<MessageCircle className="size-5" aria-hidden />
		</Button>
	);
}

/** The newest answer below a post, or the way to the first one. */
function Answers({ story }: { story: Story & { href: string } }) {
	const t = useTranslations('home.feed');
	const { answer, comments = 0, href } = story;
	const open = (
		<Link
			href={href}
			className={cn(buttonVariants({ variant: 'secondary', size: 'sm' }), 'h-11 shrink-0 px-4')}
		>
			<MessageCircle className="size-5" aria-hidden />
			{answer ? (
				<>
					{/* On a narrow phone the answer itself needs the room. */}
					<span className="min-[24rem]:hidden" aria-hidden>
						{comments}
					</span>
					<span className="max-[24rem]:sr-only">{t('comments', { count: comments })}</span>
				</>
			) : (
				t('comments', { count: comments })
			)}
		</Link>
	);
	if (!answer) return <div className="flex">{open}</div>;
	return (
		<div className="flex items-center gap-2.5">
			<MemberAvatar name={answer.memberName} size={32} />
			<p className="min-w-0 flex-1 leading-tight">
				<span className="block truncate text-meta text-muted-foreground">{answer.memberName}</span>
				<span className="line-clamp-2 text-body break-words">{answer.text}</span>
			</p>
			{open}
		</div>
	);
}

function PinboardPost({ story, isMe, lead }: { story: Story; isMe: boolean; lead: boolean }) {
	const { href } = story;
	const text = story.subjects.join(', ');
	// Words alone are enough, as in any chat; the paper is for what has a picture or opens the page.
	const pictured = lead || storyThings(story).length > 0;
	const body = pictured ? (
		<NotePicture story={story} />
	) : (
		<span className="text-lg leading-snug font-medium text-pretty break-words">{text}</span>
	);
	return (
		<>
			<PostHead story={story} isMe={isMe} />
			{href ? (
				<Link href={href} className={cn('flex', pictured ? '-mx-5' : 'rounded-lg', pressable)}>
					{body}
				</Link>
			) : (
				<div className={cn('flex', pictured && '-mx-5')}>{body}</div>
			)}
			{href && <Answers story={{ ...story, href }} />}
		</>
	);
}

/** One thing bought or done: a line, with the thing itself at its end. */
function ThingLine({
	story,
	isMe,
	thing,
	onReply,
}: {
	story: Story;
	isMe: boolean;
	thing: Thing | undefined;
	onReply: (story: Story) => void;
}) {
	const t = useTranslations('home.feed');
	const tStories = useTranslations('home.stories');
	return (
		<div className="flex items-center gap-3">
			<MemberAvatar name={story.memberName} size={40} />
			<div className="min-w-0 flex-1">
				<h3 className="line-clamp-4 text-body leading-tight font-normal break-words">
					{t.rich(story.kind === 'chore' ? 'finished' : 'bought', {
						who: richArgument(
							<b key="who" className="font-bold">
								{isMe ? tStories('you') : story.memberName}
							</b>,
						),
						self: isMe ? 'yes' : 'no',
						thing: story.subjects.join(', '),
					})}
				</h3>
				<When timestamp={story.timestamp} />
			</div>
			{thing && <ThingPhoto thing={thing} box={76} className="-my-2" />}
			{!isMe && <ReplyIcon story={story} onReply={onReply} />}
		</div>
	);
}

/** Several things, or several people on one day: one table, and below it who brought what. */
function ShoppingPost({
	trips,
	memberId,
	onReply,
}: {
	trips: Story[];
	memberId: string;
	onReply: (story: Story) => void;
}) {
	const t = useTranslations('home.feed');
	const tStories = useTranslations('home.stories');
	const locale = useLocale() as Locale;
	const [first] = trips;
	if (!first) return null;
	const things = trips.flatMap((trip) => storyThings(trip));
	if (trips.length === 1 && first.subjects.length === 1)
		return (
			<ThingLine
				story={first}
				isMe={first.memberId === memberId}
				thing={things[0]}
				onReply={onReply}
			/>
		);
	return (
		<>
			<header className="flex items-baseline justify-between gap-3">
				<h3 className="text-xl font-bold">{t('trip')}</h3>
				<When timestamp={first.timestamp} />
			</header>
			<div className="-mx-5">
				<ClothPicture things={[...new Set(things)]} />
			</div>
			{/* Two people with one thing each stand below their half of the picture. */}
			<ul
				className={cn(
					'grid gap-x-3 gap-y-2',
					trips.length === 2 &&
						trips.every((trip) => trip.subjects.length === 1) &&
						'min-[24rem]:grid-cols-2',
				)}
			>
				{trips.map((trip) => {
					const isMe = trip.memberId === memberId;
					return (
						<li key={trip.memberId} className="flex items-center gap-3">
							<MemberAvatar name={trip.memberName} size={40} />
							<p className="min-w-0 flex-1 leading-tight">
								<span className="line-clamp-2 text-body font-semibold break-words">
									{listFormat(locale).format(trip.subjects)}
								</span>
								<span className="text-meta text-muted-foreground">
									{isMe ? tStories('you') : trip.memberName}
								</span>
							</p>
							{!isMe && <ReplyIcon story={trip} onReply={onReply} />}
						</li>
					);
				})}
			</ul>
		</>
	);
}

function ReplyText({ story, onReply }: { story: Story; onReply: (story: Story) => void }) {
	const t = useTranslations('home.stories');
	return (
		<button
			type="button"
			className="relative z-2 -my-2 flex min-h-11 group-has-[form]/post:hidden items-center gap-2 self-start rounded-full text-sm font-semibold outline-none focus-visible:ring-3 focus-visible:ring-ring active:opacity-60"
			onClick={() => onReply(story)}
		>
			<MessageCircle className="size-5" aria-hidden />
			{t('replyPlaceholder')}
		</button>
	);
}

function ChorePost({
	story,
	isMe,
	onReply,
}: {
	story: Story;
	isMe: boolean;
	onReply: (story: Story) => void;
}) {
	const title = story.subjects.join(', ');
	const [thing] = storyThings(story);
	return (
		<div
			className={cn(
				'@container relative isolate flex min-h-31 flex-col justify-center gap-1.5 overflow-hidden rounded-[1.75rem] bg-[#c6efa6] px-5 py-4 text-[#123d22] dark:bg-[#1f3f2c] dark:text-[#d8f7c0]',
				pressable,
				'has-[a:focus-visible]:ring-3',
			)}
		>
			<p className="flex items-center gap-2 text-sm">
				<MemberAvatar name={story.memberName} size={24} />
				<span>
					<WhoDid story={story} isMe={isMe} />
				</span>
			</p>
			<h3
				className={cn(
					'line-clamp-3 pb-[0.08em] leading-[1.05] font-extrabold tracking-[-0.03em]',
					thing && 'w-[62%]',
				)}
				style={titleSize(title, 1.75, thing ? 104 : 160)}
			>
				{story.href ? (
					<Link href={story.href} className="outline-none after:absolute after:inset-0 after:z-1">
						{title}
					</Link>
				) : (
					title
				)}
			</h3>
			{isMe ? (
				<When timestamp={story.timestamp} className="text-current" />
			) : (
				<ReplyText story={story} onReply={onReply} />
			)}
			{thing && (
				<span
					aria-hidden
					className={cn(
						'absolute inset-y-3 right-3 -z-1 flex w-[32%] rotate-4 items-center justify-center',
						// On a narrow phone the reply line needs the whole width.
						!isMe && '@max-[19rem]:bottom-11',
					)}
				>
					{/* Fits into its column whole, a tall vacuum cleaner as well as a wide can. */}
					<ThingPhoto
						thing={thing}
						box={138}
						style={{ width: '100%', height: '100%', maxHeight: '8.5rem' }}
						className="thing-shadow"
					/>
				</span>
			)}
		</div>
	);
}

/**
 * One entry of the flat. The size follows from what happened: a line for one thing bought, a table
 * for a shopping trip, a receipt for an expense, a slip of paper for a post with a picture.
 */
export function FeedPost({
	stories,
	lead = false,
	plain = false,
}: {
	stories: Story[];
	lead?: boolean;
	/** A line instead of a card: the entry above already is one. */
	plain?: boolean;
}) {
	const { identity } = useWg();
	const [replyTo, setReplyTo] = useState<Story | null>(null);
	const [story] = stories;
	if (!story) return null;
	const isMe = story.memberId === identity.memberId;
	const picture = story.kind === 'expense' && <ReceiptPicture story={story} />;
	let post: ReactNode;
	if (story.kind === 'announcement') post = <PinboardPost story={story} isMe={isMe} lead={lead} />;
	else if (story.kind === 'shopping')
		post = <ShoppingPost trips={stories} memberId={identity.memberId} onReply={setReplyTo} />;
	else if (story.kind === 'chore')
		post = plain ? (
			<ThingLine story={story} isMe={isMe} thing={storyThings(story)[0]} onReply={setReplyTo} />
		) : (
			<ChorePost story={story} isMe={isMe} onReply={setReplyTo} />
		);
	else
		post = (
			<>
				<PostHead story={story} isMe={isMe} />
				{story.href ? (
					<Link href={story.href} className={cn('-mx-5 flex', pressable)}>
						{picture}
					</Link>
				) : (
					<div className="-mx-5 flex">{picture}</div>
				)}
				{!isMe && <ReplyText story={story} onReply={setReplyTo} />}
			</>
		);
	return (
		<article className="group/post flex min-w-0 flex-col gap-3">
			{post}
			{replyTo && (
				<StoryReply
					key={replyTo.memberId}
					person={{ memberId: replyTo.memberId, name: replyTo.memberName }}
					story={replyTo}
					onSent={() => setReplyTo(null)}
				/>
			)}
		</article>
	);
}
