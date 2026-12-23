import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { ThingTile } from '@/components/ui/thing';
import { MemberAvatar } from '@/components/wg/MemberAvatar';
import { formatEuroCents } from '@/core/utils/money';
import { relativeTimeMessage } from '@/core/utils/time';
import { dateTimeFormat } from '@/shared/i18n/intl';
import type { Locale } from '@/shared/i18n/locale';
import { useMessage } from '@/shared/i18n/message';
import { cn } from '@/shared/lib/cn';
import { FeedTile } from '../_components/FeedTile';
import { Post } from './FeedNote';
import { CostRows, PRESS, Strip } from './FeedPictures';
import { type FeedEntry, isShared } from './feed-entries';
import { Times, Trail } from './Trail';

/** One moment in the flat, always as a row; edits and settings stay a small line. */
export function FeedRow({
	entry,
	memberId,
	baseHref,
	now,
	today,
}: {
	entry: FeedEntry;
	/** The reader. */
	memberId: string;
	baseHref: string;
	now: number;
	today: boolean;
}) {
	const t = useTranslations('activity.feed');
	const message = useMessage();
	const locale = useLocale() as Locale;
	const { item, area, text, name, detail, thing, deed, steps, joined } = entry;
	const { kind } = item;
	// The app pauses a fixed cost by itself: the thing stands where otherwise a face is.
	const byApp = item.memberId === null;
	// One kind of change reads as a sentence like any other row; several stand below as a trail.
	const trail = steps !== undefined && steps.length > 1;
	const small = kind === 'audit' && !thing && !byApp && !trail;
	const href = entry.href && `${baseHref}${entry.href}`;
	const bundle = (entry.bundle ?? []).map((thing) => ({
		...thing,
		href: thing.href && `${baseHref}${thing.href}`,
	}));
	const group = bundle.length > 1;
	const shared = isShared(entry);
	const costs = deed === 'fixedCosts' || deed === 'charged';
	const who = item.memberId && item.memberId === memberId ? t('you') : item.memberName;
	const cost =
		!group &&
		item.amountCents !== undefined &&
		formatEuroCents(item.amountCents, item.currency ?? 'EUR', { locale });
	// A cash payment or a new price already stands in the sentence, which steps do not show.
	const amount = cost && (trail || !text.includes(cost)) && cost;
	const timeText = (iso: string) => {
		// Below a dated heading the clock says more than "3 days ago".
		if (!today)
			return dateTimeFormat(locale, {
				hour: '2-digit',
				minute: '2-digit',
				timeZone: 'Europe/Berlin',
			}).format(new Date(iso));
		const ago = message(relativeTimeMessage(iso, now, locale));
		// It never stands inside a sentence here.
		return ago.charAt(0).toUpperCase() + ago.slice(1);
	};
	const place = area && t(`place.${area}`);

	const [step] = steps ?? [];
	const time = (
		<>
			{step && step.count > 1 && <Times count={step.count} />}
			<time dateTime={item.timestamp} className="whitespace-nowrap">
				{timeText(item.timestamp)}
			</time>
		</>
	);

	const things =
		group &&
		(costs ? (
			<CostRows bundle={bundle} shared={shared} memberId={memberId} />
		) : (
			<Strip bundle={bundle} shared={shared} memberId={memberId} />
		));
	if (shared && deed)
		return (
			<li className="flex flex-col gap-1.5 py-2">
				<div className="flex flex-wrap items-baseline justify-between gap-x-3">
					<h3 className="min-w-0 text-body font-semibold hyphens-auto">{t(`label.${deed}`)}</h3>
					<span className="text-meta text-muted-foreground">{time}</span>
				</div>
				{things}
			</li>
		);

	const title = trail && (name ?? detail);
	const sentence = (
		<p
			className={cn(
				'[overflow-wrap:anywhere] @max-[15rem]:hyphens-auto [-webkit-hyphenate-limit-before:4] [hyphenate-limit-chars:8_4_4]',
				small ? 'text-meta' : 'text-body leading-snug',
			)}
		>
			{deed !== 'charged' && !byApp && <span className="font-bold">{who} </span>}
			<span>{trail ? name && place : text}</span>
		</p>
	);
	const facts = (
		<p className="flex flex-wrap items-baseline gap-x-2 gap-y-1 text-meta text-muted-foreground">
			{amount && <b className="font-semibold text-foreground">{amount}</b>}
			{!trail && time}
		</p>
	);
	const layout = cn('min-w-0 flex-1', small ? 'py-1.5' : 'py-2');

	let body: ReactNode;
	if (kind === 'announcement') {
		const post = { text: item.text, answers: entry.answers, href };
		body = (
			<div className={cn(layout, 'flex flex-col gap-0.5')}>
				<div className="flex flex-wrap items-baseline justify-between gap-x-3">
					{sentence}
					{facts}
				</div>
				<Post {...post} />
			</div>
		);
	} else if (things)
		body = (
			<div className={cn(layout, 'flex flex-col gap-0.5')}>
				{sentence}
				{facts}
				<div className="mt-1.5">{things}</div>
			</div>
		);
	else {
		const row = (
			<>
				{/* With large text the picture moves below the words instead of squeezing them. */}
				<div className="flex min-w-0 flex-1 basis-[8rem] flex-col gap-0.5">
					{sentence}
					{title && (
						<p className="line-clamp-3 text-body leading-snug font-semibold hyphens-auto [overflow-wrap:anywhere]">
							{title}
						</p>
					)}
					{detail && detail !== title && (
						<p className="line-clamp-2 text-meta text-muted-foreground [overflow-wrap:anywhere] @max-[15rem]:line-clamp-4 @max-[15rem]:hyphens-auto">
							{detail}
						</p>
					)}
					{(amount || !trail) && facts}
				</div>
				{thing && !byApp && (
					<FeedTile
						things={[thing]}
						ground={
							deed === 'bought'
								? 'bg-post-shopping'
								: deed === 'done'
									? 'bg-post-chore'
									: deed === 'paid'
										? 'bg-post-expense'
										: null
						}
						done={deed === 'done'}
						className={cn('self-center', item.change === 'deleted' && 'opacity-45')}
					/>
				)}
			</>
		);
		const flex = cn(layout, 'flex flex-wrap items-center gap-3 rounded-3xl');
		body = href ? (
			<Link href={href} className={cn(flex, PRESS)}>
				{row}
			</Link>
		) : (
			<div className={flex}>{row}</div>
		);
	}

	return (
		<li className="group/row @container">
			<div className="flex gap-3">
				<span aria-hidden className="flex w-[36px] shrink-0 flex-col items-center">
					{byApp ? (
						<ThingTile thing={thing ?? 'receipt'} size={36} className="mt-2" />
					) : (
						<MemberAvatar
							name={item.memberName}
							size={small ? 26 : 36}
							className={small ? 'my-0.5' : 'mt-2'}
						/>
					)}
					{(joined || trail) && (
						<span
							className={cn(
								'mt-1.5 w-0.5 flex-1 rounded-full bg-border',
								trail ? '-mb-1.5' : '-mb-1 group-last/row:hidden',
							)}
						/>
					)}
				</span>
				{body}
			</div>
			{trail && (
				<Trail
					entry={entry}
					href={href}
					timeText={timeText}
					className="pb-2 [--dot:13px] [--words:calc(36px+0.75rem)]"
				/>
			)}
		</li>
	);
}
