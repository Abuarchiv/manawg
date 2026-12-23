import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { MemberAvatar } from '@/components/wg/MemberAvatar';
import { formatEuroCents } from '@/core/utils/money';
import { relativeTimeMessage } from '@/core/utils/time';
import { dateTimeFormat } from '@/shared/i18n/intl';
import type { Locale } from '@/shared/i18n/locale';
import { useMessage } from '@/shared/i18n/message';
import { cn } from '@/shared/lib/cn';
import { Note, Post } from './FeedNote';
import { BLOCK, Cloth, CostRows, PRESS, Receipt, Strip, Tile } from './FeedPictures';
import { type FeedEntry, isShared } from './feed-entries';
import { LeadPost } from './LeadPost';

/**
 * One moment in the flat. The scale follows the weight: the newest one is a poster, one a day gets
 * a picture, single things a tile, edits and settings stay a small line.
 */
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
	const { item, text, detail, thing, deed, lead, picture, times, joined } = entry;
	const { kind } = item;
	const small = kind === 'audit' && !thing;
	const href = item.href && `${baseHref}${item.href}`;
	const bundle = (entry.bundle ?? []).map((thing) => ({
		...thing,
		href: thing.href && `${baseHref}${thing.href}`,
	}));
	const group = bundle.length > 1;
	const shared = isShared(entry);
	const costs = deed === 'fixedCosts' || deed === 'charged';
	const who = item.memberId && item.memberId === memberId ? t('you') : item.memberName;
	const amount =
		!group &&
		item.amountCents !== undefined &&
		formatEuroCents(item.amountCents, item.currency ?? 'EUR', { locale });
	const time = (
		<time dateTime={item.timestamp} className="whitespace-nowrap">
			{/* Below a dated heading the clock says more than "3 days ago". */}
			{today
				? message(relativeTimeMessage(item.timestamp, now, locale))
				: dateTimeFormat(locale, {
						hour: '2-digit',
						minute: '2-digit',
						timeZone: 'Europe/Berlin',
					}).format(new Date(item.timestamp))}
		</time>
	);

	if (lead)
		return (
			<li className="pt-1 pb-3">
				<LeadPost
					entry={{ ...entry, bundle }}
					who={who}
					time={time}
					amount={amount}
					href={href}
					memberId={memberId}
				/>
			</li>
		);

	const things =
		group &&
		(costs ? (
			<CostRows bundle={bundle} shared={shared} memberId={memberId} />
		) : picture === undefined ? (
			<Strip bundle={bundle} shared={shared} memberId={memberId} />
		) : (
			<div className={cn(BLOCK, 'bg-post-shopping px-2.5 pt-2.5 pb-3')}>
				<Cloth style={{ inset: '-48px -10% 58px', transform: 'rotate(-2deg)' }} />
				<Strip bundle={bundle} shared={shared} memberId={memberId} onGround />
			</div>
		));
	if (shared && deed)
		return (
			<li className="flex flex-col gap-2 pt-4 pb-3">
				<div className="flex flex-wrap items-baseline justify-between gap-x-3">
					<h3 className="min-w-0 text-lg font-bold hyphens-auto">{t(`label.${deed}`)}</h3>
					<span className="text-meta text-muted-foreground">{time}</span>
				</div>
				{things}
			</li>
		);

	const receipt = picture !== undefined && deed === 'paid' && amount;
	const sentence = (
		<p
			className={cn(
				'[overflow-wrap:anywhere] @max-[15rem]:hyphens-auto [-webkit-hyphenate-limit-before:4] [hyphenate-limit-chars:8_4_4]',
				small ? 'text-meta' : 'text-body leading-snug',
			)}
		>
			{deed !== 'charged' && <span className="font-bold">{who} </span>}
			<span>{text}</span>
		</p>
	);
	const facts = (
		<p className="text-meta text-muted-foreground [overflow-wrap:anywhere]">
			{amount && !receipt && <b className="mr-2 text-body font-bold text-foreground">{amount}</b>}
			{time}
			{times && `, ${t('times', { count: String(times) })}`}
		</p>
	);
	const layout = cn('min-w-0 flex-1', small ? 'py-2' : 'py-2.5');

	let body: ReactNode;
	if (kind === 'announcement') {
		const post = { text: item.text, answers: entry.answers, href };
		body = (
			<div className={cn(layout, 'flex flex-col gap-2')}>
				<div className="flex flex-wrap items-baseline justify-between gap-x-3">
					{sentence}
					{facts}
				</div>
				{picture === undefined ? <Post {...post} /> : <Note {...post} thing={thing} />}
			</div>
		);
	} else if (things)
		body = (
			<div className={cn(layout, 'flex flex-col gap-0.5')}>
				{sentence}
				{facts}
				<div className="mt-2">{things}</div>
			</div>
		);
	else {
		const row = (
			<>
				{/* With large text the picture moves below the words instead of squeezing them. */}
				<div className="flex min-w-0 flex-1 basis-[8rem] flex-col gap-0.5">
					{sentence}
					{detail && (
						<p className="line-clamp-2 text-meta text-muted-foreground [overflow-wrap:anywhere]">
							{detail}
						</p>
					)}
					{facts}
					{receipt && (
						<div className="mt-2">
							<Receipt
								cents={item.amountCents ?? 0}
								amount={receipt}
								thing={thing}
								turn={picture}
							/>
						</div>
					)}
				</div>
				{thing && !receipt && (
					<Tile
						thing={thing}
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
		<li className="group/row @container flex gap-3">
			<span aria-hidden className="flex w-[44px] shrink-0 flex-col items-center">
				<MemberAvatar
					name={item.memberName}
					size={small ? 30 : 44}
					className={small ? 'my-1' : 'mt-2.5'}
				/>
				{joined && (
					<span className="mt-1.5 -mb-1 w-0.5 flex-1 rounded-full bg-border group-last/row:hidden" />
				)}
			</span>
			{body}
		</li>
	);
}
