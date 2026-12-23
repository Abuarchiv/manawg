import { useTranslations } from 'next-intl';
import { MemberAvatar } from '@/components/wg/MemberAvatar';
import { cn } from '@/shared/lib/cn';
import { Answers, NoteCard } from './FeedNote';
import type { FeedEntry } from './feed-entries';
import { Poster } from './LeadPost';

/** The same thing done again. */
export function Times({ count }: { count: number }) {
	const t = useTranslations('activity.feed');
	return (
		<span className="rounded-full bg-secondary px-2.5 py-0.5 text-meta whitespace-nowrap text-foreground">
			{t('times', { count: String(count) })}
		</span>
	);
}

/** What happened to an entry, newest first, one 44 px step below the other, and who answered. */
export function Trail({
	entry: { steps = [], answers },
	href,
	timeText,
	className,
}: {
	entry: FeedEntry;
	href: string | undefined;
	timeText: (iso: string) => string;
	/** Sets `--dot` and `--words`, where the dots and the words begin. */
	className: string;
}) {
	const t = useTranslations('activity.feed');
	return (
		<div className={className}>
			<ol aria-label={t('steps')}>
				{steps.map((step, index) => {
					const before = steps[index - 1];
					const time = timeText(step.at);
					return (
						<li
							key={step.at + step.change}
							className={cn(
								'relative flex flex-wrap items-center gap-x-2.5 py-2.5 pl-(--words) text-body leading-6',
								'before:absolute before:top-[calc(1.375rem-6px)] before:left-(--dot) before:size-[12px] before:rounded-full before:border-2 before:border-foreground/50',
								'not-last:after:absolute not-last:after:top-[calc(1.375rem+10px)] not-last:after:-bottom-[calc(1.375rem-10px)] not-last:after:left-[calc(var(--dot)+5px)] not-last:after:w-0.5 not-last:after:bg-border',
								index === 0 && 'before:border-foreground before:bg-foreground',
							)}
						>
							<span className="min-w-0 font-semibold hyphens-auto [overflow-wrap:anywhere] [-webkit-hyphenate-limit-after:3] [-webkit-hyphenate-limit-before:4] [hyphenate-limit-chars:8_4_3]">
								{step.text}
							</span>
							{step.count > 1 && <Times count={step.count} />}
							{/* The same time again says nothing new. */}
							{(!before || timeText(before.at) !== time) && (
								<time dateTime={step.at} className="ml-auto text-meta text-muted-foreground">
									{time}
								</time>
							)}
						</li>
					);
				})}
			</ol>
			{answers && href && (
				<div className="flex min-h-11 flex-wrap items-center justify-between gap-x-3 pt-1 pl-(--words) @max-[15rem]:pl-0">
					<Answers answers={answers} href={href} onNote={false} />
				</div>
			)}
		</div>
	);
}

/** What one person did to one entry in a row: the entry as a picture, below it step by step. */
export function ChangeBlock({
	entry,
	who,
	place,
	amount,
	href,
	timeText,
}: {
	entry: FeedEntry;
	who: string;
	/** Where the entry is, "im Putzplan". */
	place: string | undefined;
	/** What the entry costs. */
	amount: string | false;
	href: string | undefined;
	timeText: (iso: string) => string;
}) {
	const { item, area, name, detail, thing } = entry;
	return (
		<li className="@container flex flex-col gap-3 pt-2 pb-5">
			<p className="flex items-center gap-2.5 text-body">
				<MemberAvatar name={item.memberName} size={36} />
				<span className="min-w-0 [overflow-wrap:anywhere]">
					<b className="font-bold">{who}</b> {place}
				</span>
			</p>
			{area === 'pinboard' && name ? (
				<NoteCard text={name} thing={thing} href={href} />
			) : (
				(name || detail) && <Poster entry={entry} amount={amount} href={href} />
			)}
			<Trail entry={entry} href={href} timeText={timeText} className="[--dot:7px] [--words:34px]" />
		</li>
	);
}
