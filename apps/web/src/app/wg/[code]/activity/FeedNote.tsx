import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { MemberAvatar } from '@/components/wg/MemberAvatar';
import { cn } from '@/shared/lib/cn';
import { PRESS } from './FeedPictures';
import type { FeedEntry } from './feed-entries';

const MAX_FACES = 4;

/** Who answered a post, and the way to answer. */
export function Answers({ answers, href }: { answers: FeedEntry['answers']; href: string }) {
	const t = useTranslations('activity.feed');
	return (
		<>
			{answers && (
				<Link
					href={href}
					className={cn('flex min-h-11 min-w-0 items-center gap-2 rounded-full pr-1', PRESS)}
				>
					<span aria-hidden className="flex shrink-0">
						{answers.people.slice(0, MAX_FACES).map((person) => (
							<MemberAvatar
								key={person.id}
								name={person.name}
								size={24}
								className="-ml-2 border-2 border-background first:ml-0"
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
					'-mx-2 flex min-h-11 items-center rounded-full px-2 text-meta font-semibold text-muted-foreground',
					PRESS,
				)}
			>
				{t('answer')}
			</Link>
		</>
	);
}

interface PostProps {
	text: string;
	answers: FeedEntry['answers'];
	href: string | undefined;
}

/** A post in its own words, as in any chat. */
export function Post({ text, answers, href }: PostProps) {
	const words = <span className="line-clamp-4 text-pretty [overflow-wrap:anywhere]">{text}</span>;
	const layout = 'block rounded-xl text-body leading-snug font-semibold @max-[15rem]:hyphens-auto';
	return (
		<>
			{href ? (
				<Link href={href} className={cn(layout, PRESS)}>
					{words}
				</Link>
			) : (
				<p className={layout}>{words}</p>
			)}
			{href && (
				<div className="-my-1.5 flex min-h-11 flex-wrap items-center gap-x-4">
					<Answers answers={answers} href={href} />
				</div>
			)}
		</>
	);
}
