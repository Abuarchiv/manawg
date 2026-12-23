import { Check } from 'lucide-react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import { ThingPhoto } from '@/components/ui/thing';
import { MemberAvatar } from '@/components/wg/MemberAvatar';
import { cn } from '@/shared/lib/cn';
import { type Thing, thingRatio } from '@/shared/things';
import { titleSize } from '../_components/FeedPictures';
import { Note } from './FeedNote';
import { BLOCK, Cloth, CostRows, PRESS, Slip, Strip } from './FeedPictures';
import { type FeedEntry, isShared } from './feed-entries';
import type { Deed } from './feed-titles';

const SHOPPING = 'bg-post-shopping text-[#271507] dark:text-[#fff6dc]';
const GROUND: Record<Deed, string> = {
	done: 'bg-post-chore text-on-post-chore',
	chores: 'bg-post-chore text-on-post-chore',
	paid: 'bg-post-expense',
	fixedCosts: 'bg-post-expense',
	charged: 'bg-post-expense',
	bought: SHOPPING,
	added: SHOPPING,
	supplies: SHOPPING,
};

/** The photo runs out of the picture at the right; a tall thing keeps its top and loses its foot. */
function Photo({ thing, box }: { thing: Thing; box: number }) {
	const tall = thingRatio(thing) < 0.8;
	return (
		<span
			aria-hidden
			className={cn(
				'absolute right-0 -z-1 flex w-[44%] justify-center @max-[15rem]:hidden',
				tall ? 'top-3.5' : 'inset-y-0 items-center',
			)}
		>
			<ThingPhoto
				thing={thing}
				box={box}
				style={{ maxWidth: '42cqw' }}
				className={cn(
					'thing-shadow motion-safe:transition-transform motion-safe:duration-300 motion-safe:group-active/lead:rotate-0',
					tall ? 'rotate-8' : 'rotate-4',
				)}
			/>
		</span>
	);
}

/**
 * The newest thing that happened, as the one large picture of the page. The ground has the colour
 * of its area.
 */
export function LeadPost({
	entry,
	who,
	time,
	amount,
	href,
	memberId,
}: {
	entry: FeedEntry;
	who: string;
	time: ReactNode;
	amount: string | false;
	href: string | undefined;
	/** The reader. */
	memberId: string;
}) {
	const t = useTranslations('activity.feed');
	const { item, deed, name = '', thing, bundle = [] } = entry;
	const shared = isShared(entry);
	const head = (
		<p className="flex items-center gap-2.5 text-body">
			<MemberAvatar name={item.memberName} size={36} className="ring-2 ring-white/60" />
			<span className="flex min-w-0 flex-wrap items-baseline gap-x-2.5">
				<span className="font-bold [overflow-wrap:anywhere]">{who}</span>
				<span className="text-meta">{time}</span>
			</span>
		</p>
	);
	if (!deed)
		return <Note text={item.text} thing={thing} answers={entry.answers} href={href} head={head} />;

	const label = t(`label.${deed}`);
	const frame = cn(
		BLOCK,
		GROUND[deed],
		'group/lead flex flex-col gap-5 px-4.5 pt-4 pb-4.5 before:absolute before:inset-0 before:-z-1 before:bg-[radial-gradient(ellipse_at_84%_20%,rgb(255_255_255/0.45),transparent_60%)] dark:before:opacity-20',
	);
	const costs = deed === 'fixedCosts' || deed === 'charged';
	// Several people have no common face; they stand at the things.
	const heading = (
		<div className={cn(costs && 'max-w-[52%] @max-[15rem]:max-w-full')}>
			<h3 className="text-2xl leading-[1.05] font-extrabold text-balance @max-[15rem]:hyphens-auto">
				{label}
			</h3>
			{shared && <p className="mt-1.5 text-meta">{time}</p>}
		</div>
	);

	if (bundle.length > 1 && costs) {
		const photos = [...new Set(bundle.flatMap((cost) => cost.thing ?? []))].slice(0, 2);
		return (
			<>
				<div className={cn(frame, 'mb-2 min-h-[150px] justify-end')}>
					{!shared && head}
					{heading}
					<span
						aria-hidden
						className="absolute inset-y-0 right-0 -z-1 flex w-[50%] items-center justify-center @max-[15rem]:hidden"
					>
						{photos.map((photo, index) => (
							<ThingPhoto
								key={photo}
								thing={photo}
								box={124}
								style={{ maxWidth: '25cqw' }}
								className={cn('thing-shadow', index ? 'mt-6 rotate-8' : '-mt-20 -rotate-6')}
							/>
						))}
					</span>
				</div>
				<CostRows bundle={bundle} shared={shared} memberId={memberId} />
			</>
		);
	}
	if (bundle.length > 1)
		return (
			<div className={frame}>
				{!shared && head}
				{heading}
				<div className="relative -mx-4.5 px-3">
					{deed === 'bought' && (
						<Cloth style={{ inset: '6px -10% 46px', transform: 'rotate(-2deg)' }} />
					)}
					<Strip bundle={bundle} shared={shared} memberId={memberId} onGround />
				</div>
			</div>
		);

	const photo = thing ?? (GROUND[deed] === SHOPPING ? 'tote' : undefined);
	const body = (
		<>
			{deed === 'bought' && (
				<Cloth style={{ inset: '-20% -30% -20% 56%', transform: 'rotate(9deg)' }} />
			)}
			<div className={cn(photo && 'max-w-[58%] @max-[15rem]:max-w-full')}>{head}</div>
			{deed === 'paid' && amount ? (
				<Slip amount={amount} className="mt-1 mb-1 max-w-[64%] gap-2.5 self-start -rotate-3">
					<h3 className="line-clamp-2 border-b border-dashed border-current/40 pb-2.5 text-body leading-tight font-bold [overflow-wrap:anywhere]">
						{name}
					</h3>
				</Slip>
			) : (
				<div className={cn('mt-auto flex flex-col gap-1', photo && 'w-[62%] @max-[15rem]:w-full')}>
					<span className="flex items-center gap-2 text-sm font-semibold">
						{deed === 'done' && (
							<span className="flex size-5.5 shrink-0 items-center justify-center rounded-full bg-on-post-chore text-post-chore">
								<Check aria-hidden className="size-3.5" strokeWidth={3.5} />
							</span>
						)}
						{label}
					</span>
					<h3
						className="line-clamp-3 pb-[0.08em] leading-[1.03] font-extrabold tracking-[-0.04em] [overflow-wrap:anywhere] @max-[15rem]:hyphens-auto"
						style={titleSize(name, 2.125, photo ? 98 : 160)}
					>
						{name}
					</h3>
					{amount && <span className="text-lg font-bold">{amount}</span>}
				</div>
			)}
			{photo && <Photo thing={photo} box={deed === 'paid' ? 190 : 172} />}
		</>
	);
	const poster = cn(frame, 'min-h-[169px]');
	return href ? (
		<Link href={href} className={cn(poster, PRESS)}>
			{body}
		</Link>
	) : (
		<div className={poster}>{body}</div>
	);
}
