'use client';

import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { ThingPhoto } from '@/components/ui/thing';
import { MemberAvatar } from '@/components/wg/MemberAvatar';
import { useWg } from '@/components/wg/WgContextProvider';
import type { Story } from '@/composition/stories';
import { listFormat } from '@/shared/i18n/intl';
import type { Locale } from '@/shared/i18n/locale';
import { type MessageKey, useMessage } from '@/shared/i18n/message';
import { cn } from '@/shared/lib/cn';
import { thingTone } from '@/shared/things';
import type { Replies } from '../_hooks/use-replies';
import { ClothPicture, ReceiptPicture, titleSize } from './FeedPictures';
import { FeedAnswers, ReplyRow } from './FeedReply';
import { NotePost } from './NotePost';
import { storyThings } from './story-things';
import { When } from './When';

const pressable =
	'outline-none focus-visible:ring-3 focus-visible:ring-ring motion-safe:transition-transform motion-safe:duration-150 motion-safe:active:scale-[0.98]';

interface EntryProps {
	story: Story;
	isMe: boolean;
	replies: Replies;
}

/** Who did what and, at the end of the line, when: the first line of every entry. */
function PostHead({
	stories,
	what,
	picture,
}: {
	stories: Story[];
	/** Follows the name; without it the kind of the entry says what was done. */
	what?: string;
	/** Instead of the faces. */
	picture?: ReactNode;
}) {
	const t = useTranslations('home.stories');
	const message = useMessage();
	const locale = useLocale() as Locale;
	const { identity } = useWg();
	const [story] = stories;
	if (!story) return null;
	const mine = stories.some(({ memberId }) => memberId === identity.memberId);
	const did =
		stories.length > 1
			? 'trips'
			: story.kind === 'announcement'
				? (story.postKind ?? 'info')
				: story.kind;
	return (
		<header className="flex items-center gap-3">
			{picture ?? (
				<span aria-hidden className="flex shrink-0 -space-x-4">
					{stories.slice(0, 3).map(({ memberId, memberName }) => (
						<MemberAvatar
							key={memberId}
							name={memberName}
							size={40}
							className="not-first:ring-2 not-first:ring-background"
						/>
					))}
				</span>
			)}
			<div className="flex min-w-0 flex-1 items-baseline gap-x-3 @max-[14rem]:flex-col">
				<h3 className="min-w-0 flex-1 text-body leading-tight font-normal text-pretty break-words @max-[14rem]:hyphens-auto">
					<b className="font-bold">
						{listFormat(locale).format(
							stories.map(({ memberId, memberName }) =>
								memberId === identity.memberId ? t('you') : memberName,
							),
						)}
					</b>{' '}
					{what ??
						message({
							key: `home.feed.did.${did}` as MessageKey,
							values: { self: mine ? 'yes' : 'no' },
						})}
				</h3>
				<When timestamp={story.timestamp} />
			</div>
		</header>
	);
}

/** One thing bought or done: a line, with the thing in the ring of a story. */
function ThingLine({ story, isMe, replies }: EntryProps) {
	const t = useTranslations('home.feed.line');
	const [thing] = storyThings(story);
	return (
		<>
			<PostHead
				stories={[story]}
				what={t(story.kind === 'chore' ? 'chore' : 'shopping', {
					self: isMe ? 'yes' : 'no',
					thing: story.subjects.join(', '),
				})}
				picture={
					thing && (
						<span
							aria-hidden
							className="relative flex size-[56px] shrink-0 items-center justify-center rounded-full @max-[14rem]:hidden"
							style={{ background: thingTone(thing) }}
						>
							<ThingPhoto thing={thing} box={46} />
							<MemberAvatar
								name={story.memberName}
								size={24}
								className="absolute -right-1 -bottom-1 box-content border-2 border-background"
							/>
						</span>
					)
				}
			/>
			<ReplyRow
				story={story}
				isMe={isMe}
				replies={replies}
				// Below the words, not below the picture.
				className={cn(thing && '-mt-5 pl-[68px] @max-[14rem]:-mt-2 @max-[14rem]:pl-0')}
			/>
			<FeedAnswers story={story} replies={replies} />
		</>
	);
}

/** Several things, or several people on one day: one table, and below it who brought what. */
function ShoppingPost({ trips, replies }: { trips: Story[]; replies: Replies }) {
	const { identity } = useWg();
	const locale = useLocale() as Locale;
	const things = trips.flatMap((trip) => storyThings(trip));
	return (
		<>
			<PostHead stories={trips} />
			<div className="-mx-5">
				<ClothPicture things={[...new Set(things)]} />
			</div>
			{trips.map((trip) => (
				<section key={trip.memberId} className="flex flex-col gap-3">
					<p className="flex items-center gap-2.5 text-body leading-snug font-semibold">
						{trips.length > 1 && <MemberAvatar name={trip.memberName} size={32} />}
						<span className="line-clamp-3 min-w-0 flex-1 break-words">
							{listFormat(locale).format(trip.subjects)}
						</span>
					</p>
					<ReplyRow story={trip} isMe={trip.memberId === identity.memberId} replies={replies} />
					<FeedAnswers story={trip} replies={replies} />
				</section>
			))}
		</>
	);
}

function ChorePost({ story, isMe, replies }: EntryProps) {
	const title = story.subjects.join(', ');
	const [thing] = storyThings(story);
	return (
		<>
			<div
				className={cn(
					'@container relative isolate flex min-h-36 flex-col gap-3 overflow-hidden rounded-[28px] bg-post-chore px-[20px] py-4 text-on-post-chore [&_time]:text-current',
					pressable,
					'has-[a:focus-visible]:ring-3',
				)}
			>
				<PostHead stories={[story]} />
				<p
					className={cn(
						'my-auto line-clamp-3 pb-[0.08em] leading-[1.05] font-extrabold tracking-[-0.03em] break-words hyphens-auto',
						thing && 'w-[62%] @max-[14rem]:w-full',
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
				</p>
				<ReplyRow story={story} isMe={isMe} replies={replies} />
				{thing && (
					<span
						aria-hidden
						className="absolute top-14 right-3 bottom-2 -z-1 flex w-[32%] rotate-4 items-center justify-center @max-[14rem]:hidden"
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
			<FeedAnswers story={story} replies={replies} />
		</>
	);
}

/**
 * One entry of the flat. The size follows from what happened: a line for one thing bought, a table
 * for a shopping trip, a receipt for an expense, a slip of paper for a post with a picture.
 */
export function FeedPost({
	stories,
	replies,
	lead = false,
	plain = false,
}: {
	stories: Story[];
	replies: Replies;
	lead?: boolean;
	/** A line instead of a card: the entry above already is one. */
	plain?: boolean;
}) {
	const { identity } = useWg();
	const [story] = stories;
	if (!story) return null;
	const isMe = story.memberId === identity.memberId;
	const entry = { story, isMe, replies };
	const single = stories.length === 1 && story.subjects.length === 1;
	let post: ReactNode;
	if (story.kind === 'announcement' || story.kind === 'expense')
		post = (
			<>
				<PostHead stories={[story]} />
				{story.kind === 'announcement' ? (
					<NotePost story={story} pictured={lead || storyThings(story).length > 0} />
				) : story.href ? (
					<Link href={story.href} className={cn('-mx-5 flex', pressable)}>
						<ReceiptPicture story={story} />
					</Link>
				) : (
					<div className="-mx-5 flex">
						<ReceiptPicture story={story} />
					</div>
				)}
				<ReplyRow {...entry} />
				<FeedAnswers story={story} replies={replies} />
			</>
		);
	else if (story.kind === 'shopping')
		post = single ? <ThingLine {...entry} /> : <ShoppingPost trips={stories} replies={replies} />;
	else post = plain ? <ThingLine {...entry} /> : <ChorePost {...entry} />;
	return (
		// Its width in rem tells an enlarged text (below 14rem) from a small phone (17.5rem and more).
		<article className="@container flex min-w-0 flex-col gap-3">{post}</article>
	);
}
