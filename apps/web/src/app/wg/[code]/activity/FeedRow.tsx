import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { MemberAvatar } from '@/components/wg/MemberAvatar';
import { PersonThing } from '@/components/wg/PersonThing';
import { useWg } from '@/components/wg/WgContextProvider';
import { formatMoney } from '@/core/utils/money';
import { DEFAULT_CURRENCY } from '@/core/validators/currencies';
import { dateTimeFormat, listFormat } from '@/shared/i18n/intl';
import type { Locale } from '@/shared/i18n/locale';
import { cn } from '@/shared/lib/cn';
import { CostRows, PRESS } from './CostRows';
import { Post } from './FeedNote';
import { type FeedEntry, isShared } from './feed-entries';
import { Times, Trail } from './Trail';

/** One moment in the flat, always as a row; edits and settings stay a small line. */
export function FeedRow({
	entry,
	memberId,
	baseHref,
}: {
	entry: FeedEntry;
	/** The reader. */
	memberId: string;
	baseHref: string;
}) {
	const t = useTranslations('activity.feed');
	const locale = useLocale() as Locale;
	const { wg } = useWg();
	const { item, area, text, name, thing, deed, steps, joined } = entry;
	const { kind } = item;
	// The app pauses a fixed cost by itself: the thing stands where otherwise a face is.
	const byApp = item.memberId === null;
	// One kind of change reads as a sentence like any other row; several stand below as a trail.
	const trail = steps !== undefined && steps.length > 1;
	const words = kind === 'announcement' ? item.text : entry.answers && entry.detail;
	const small = kind === 'audit' && !thing && !byApp && !trail && !words;
	const bundle = (entry.bundle ?? []).map((thing) => ({
		...thing,
		href: thing.href && `${baseHref}${thing.href}`,
	}));
	const group = bundle.length > 1;
	const shared = isShared(entry);
	const costs = group && (deed === 'fixedCosts' || deed === 'charged');
	/** Several things bought or added at once: their names, on the way to the list they are on. */
	const goods = group && !costs;
	const detail = goods ? listFormat(locale).format(bundle.map(({ name }) => name)) : entry.detail;
	const target = goods ? entry.bundle?.[0]?.href?.split('?')[0] : entry.href;
	const href = target && `${baseHref}${target}`;
	const pictures = goods
		? [...new Set(bundle.flatMap(({ thing }) => thing ?? []))]
		: thing || byApp
			? [thing ?? ('receipt' as const)]
			: [];
	const who = item.memberId && item.memberId === memberId ? t('you') : item.memberName;
	const cost =
		!group &&
		item.amountCents !== undefined &&
		formatMoney(item.amountCents, item.currency ?? DEFAULT_CURRENCY, { locale });
	// A cash payment or a new price already stands in the sentence, which steps do not show.
	const amount = cost && (trail || !text.includes(cost)) && cost;
	// Every day has its heading, so the clock is enough.
	const timeText = (iso: string) =>
		dateTimeFormat(locale, {
			hour: '2-digit',
			minute: '2-digit',
			timeZone: wg.timeZone,
		}).format(new Date(iso));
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

	if (shared && costs && deed)
		return (
			<li className="flex flex-col gap-1.5 py-2">
				<div className="flex flex-wrap items-baseline justify-between gap-x-3">
					<h3 className="min-w-0 text-body font-semibold hyphens-auto">{t(`label.${deed}`)}</h3>
					<span className="text-meta text-muted-foreground">{time}</span>
				</div>
				<CostRows bundle={bundle} shared charged={deed === 'charged'} memberId={memberId} />
			</li>
		);

	const title = trail && (name ?? detail);
	// Without an amount or people next to it, the time ends the sentence instead of a line of its own.
	const timeOnly = !trail && !amount && !shared;
	const sentence = (
		<p
			className={cn(
				'[overflow-wrap:anywhere] @max-[15rem]:hyphens-auto [hyphenate-limit-chars:8_4_4]',
				small ? 'text-meta' : 'text-body leading-snug',
			)}
		>
			{shared && deed ? (
				<span className="font-bold">{t(`label.${deed}`)}</span>
			) : (
				<>
					<span>
						{deed !== 'charged' && !byApp && <span className="font-bold">{who} </span>}
						{trail ? name && place : text}
					</span>
					{timeOnly && <span className="ml-2 text-meta text-muted-foreground">{time}</span>}
				</>
			)}
		</p>
	);
	const facts = !timeOnly && (
		<p className="flex flex-wrap items-baseline gap-x-2 gap-y-1 text-meta text-muted-foreground">
			{amount && <b className="font-semibold text-foreground">{amount}</b>}
			{shared && (
				<span>
					{listFormat(locale).format([
						...new Set(bundle.map(({ by }) => (by.id === memberId ? t('you') : by.name))),
					])}
				</span>
			)}
			{!trail && time}
		</p>
	);
	const layout = cn('min-w-0 flex-1', small ? 'py-1.5' : 'py-2');

	let body: ReactNode;
	if (words) {
		body = (
			<div className={cn(layout, 'flex flex-col gap-0.5')}>
				<div className="flex flex-wrap items-baseline justify-between gap-x-3">
					{sentence}
					{facts}
				</div>
				<Post text={words} answers={entry.answers} href={href} />
			</div>
		);
	} else if (costs)
		body = (
			<div className={cn(layout, 'flex flex-col gap-0.5')}>
				{sentence}
				{facts}
				<div className="mt-1.5">
					<CostRows bundle={bundle} shared={shared} memberId={memberId} />
				</div>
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
						<p
							className={cn(
								'text-meta text-muted-foreground [overflow-wrap:anywhere] @max-[15rem]:hyphens-auto',
								// The names of what was bought stand nowhere else.
								!goods && 'line-clamp-2 @max-[15rem]:line-clamp-4',
							)}
						>
							{detail}
						</p>
					)}
					{(amount || !trail) && facts}
				</div>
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
				<span aria-hidden className="flex w-10 shrink-0 flex-col items-center">
					{pictures.length > 0 && !costs && !words ? (
						<PersonThing
							things={pictures}
							name={byApp || shared ? undefined : item.memberName}
							size={40}
							done={deed === 'done'}
							className={cn('mt-2', item.change === 'deleted' && 'opacity-45')}
						/>
					) : (
						<MemberAvatar
							name={item.memberName}
							size={small ? 26 : 40}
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
					className="pb-2 [--dot:15px] [--words:calc(2.5rem+0.75rem)]"
				/>
			)}
		</li>
	);
}
