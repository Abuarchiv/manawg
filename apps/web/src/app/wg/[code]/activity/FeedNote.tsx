import { MessageCircle } from 'lucide-react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { buttonVariants } from '@/components/ui/button';
import { ThingPhoto } from '@/components/ui/thing';
import { MemberAvatar } from '@/components/wg/MemberAvatar';
import { cn } from '@/shared/lib/cn';
import { type Thing, thingRatio } from '@/shared/things';
import { BLOCK, GLOW, PRESS } from './FeedPictures';
import type { FeedEntry } from './feed-entries';

const MAX_FACES = 4;
/** A lined sheet on its pink ground, readable by day and by night. */
const SLIP =
	'story-note relative px-3.5 pt-5 pb-4 text-[min(1.125rem,13cqw)] font-bold hyphens-auto text-[#17181a] shadow-md [--tape:min(6rem,50cqw)] dark:brightness-90';

/** Who answered a post, and the way to answer. */
export function Answers({
	answers,
	href,
	onNote,
}: {
	answers: FeedEntry['answers'];
	href: string;
	/** Beside the photo they stand one below the other. */
	onNote: boolean;
}) {
	const t = useTranslations('activity.feed');
	return (
		<>
			{answers && (
				<Link
					href={href}
					className={cn(
						'flex min-h-11 min-w-0 items-center gap-2 rounded-full pr-1',
						onNote && 'basis-full',
						PRESS,
					)}
				>
					<span aria-hidden className="flex shrink-0">
						{answers.people.slice(0, MAX_FACES).map((person) => (
							<MemberAvatar
								key={person.id}
								name={person.name}
								size={30}
								className={cn(
									'-ml-2 border-2 first:ml-0',
									onNote ? 'border-post-note' : 'border-background',
								)}
							/>
						))}
					</span>
					<span className="min-w-0 text-meta font-semibold">
						{t('answers', { count: answers.count })}
					</span>
				</Link>
			)}
			<Link
				href={href}
				className={cn(
					buttonVariants({ variant: 'secondary', size: 'sm' }),
					'min-h-11 px-4',
					onNote &&
						'row-start-2 justify-self-start bg-background hover:bg-background/80 @max-[14rem]:px-3 @max-[14rem]:[&_svg]:hidden',
				)}
			>
				<MessageCircle aria-hidden />
				{t('answer')}
			</Link>
		</>
	);
}

/** The words of a post, which open it. */
function Words({
	href,
	className,
	children,
}: {
	href: string | undefined;
	className: string;
	children: ReactNode;
}) {
	const text = (
		<span className="line-clamp-6 text-pretty [overflow-wrap:anywhere]">{children}</span>
	);
	return href ? (
		<Link href={href} className={cn(className, PRESS)}>
			{text}
		</Link>
	) : (
		<span className={className}>{text}</span>
	);
}

interface PostProps {
	text: string;
	answers: FeedEntry['answers'];
	href: string | undefined;
}

/** A post in its own words, as in any chat. */
export function Post({ text, answers, href }: PostProps) {
	return (
		<>
			<Words
				href={href}
				className="rounded-xl text-lg leading-snug font-semibold @max-[15rem]:hyphens-auto"
			>
				{text}
			</Words>
			{href && (
				<div className="flex min-h-11 flex-wrap items-center justify-between gap-x-3">
					<Answers answers={answers} href={href} onNote={false} />
				</div>
			)}
		</>
	);
}

/** A post on its slip of paper with the thing it is about. */
export function Note({
	text,
	thing,
	answers,
	href,
	head,
}: PostProps & {
	thing: Thing | undefined;
	/** Who wrote it, when the picture stands alone. */
	head?: ReactNode;
}) {
	return (
		<div className={cn(BLOCK, GLOW, 'flex flex-col bg-post-note px-3.5 pb-3 text-on-post-note')}>
			{/* The whole picture opens the post. */}
			{href && <Link href={href} tabIndex={-1} aria-hidden className="absolute inset-0 -z-1" />}
			{head && <div className="px-1 pt-4">{head}</div>}
			<Words href={href} className={cn(SLIP, 'mt-7 w-full -rotate-1')}>
				{text}
			</Words>
			<div
				className={cn(
					'relative flex flex-wrap items-center justify-between gap-x-2 @min-[14rem]:grid @min-[14rem]:grid-cols-[auto_1fr] @min-[14rem]:items-end',
					// The photo makes room between the tilted slip and the button; without one it is missing.
					!thing && 'mt-4',
				)}
			>
				{href && <Answers answers={answers} href={href} onNote />}
				{thing && (
					<span
						aria-hidden
						className={cn(
							'-mt-3 -mr-1 ml-auto @max-[14rem]:[zoom:0.78] @min-[14rem]:col-start-2 @min-[14rem]:row-span-2 @min-[14rem]:row-start-1',
							head ? '-z-1 @min-[14rem]:-mt-14' : '@min-[14rem]:-mt-4',
						)}
					>
						<ThingPhoto thing={thing} box={head ? 140 : 108} className="thing-shadow rotate-6" />
					</span>
				)}
			</div>
		</div>
	);
}

/** The slip with its thing beside it, as the picture above what somebody changed on a post. */
export function NoteCard({
	text,
	thing,
	href,
}: Omit<PostProps, 'answers'> & { thing: Thing | undefined }) {
	return (
		<div
			className={cn(
				BLOCK,
				GLOW,
				'flex min-h-[156px] items-center bg-post-note px-3.5 py-6 text-on-post-note',
			)}
		>
			{href && <Link href={href} tabIndex={-1} aria-hidden className="absolute inset-0 -z-1" />}
			<Words
				href={href}
				className={cn(SLIP, 'z-1 -rotate-3', thing ? 'w-[66%] @max-[14rem]:w-full' : 'w-full')}
			>
				{text}
			</Words>
			{thing && (
				<span
					aria-hidden
					className="absolute top-1/2 right-1 flex w-[31%] -translate-y-1/2 justify-center @max-[14rem]:hidden"
				>
					{/* A tall thing stands there whole; a wide one runs over the edge. */}
					<ThingPhoto
						thing={thing}
						box={148}
						className="thing-shadow rotate-3"
						style={thingRatio(thing) < 1 ? { maxWidth: '31cqw' } : {}}
					/>
				</span>
			)}
		</div>
	);
}
