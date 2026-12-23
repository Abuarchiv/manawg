import { Check, ShoppingBasket } from 'lucide-react';
import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import type { CSSProperties, ReactNode } from 'react';
import { ThingPhoto, ThingTile } from '@/components/ui/thing';
import { MemberAvatar } from '@/components/wg/MemberAvatar';
import { formatEuroCents } from '@/core/utils/money';
import type { Locale } from '@/shared/i18n/locale';
import { cn } from '@/shared/lib/cn';
import { type Thing, thingRatio, thingTone } from '@/shared/things';
import type { BundleItem } from './feed-entries';

export const PRESS =
	'outline-none focus-visible:ring-3 focus-visible:ring-ring motion-safe:transition-transform motion-safe:duration-150 motion-safe:active:scale-[0.98]';
export const BLOCK = '@container relative isolate overflow-hidden rounded-3xl';
/** Light from above on a coloured ground. */
export const GLOW =
	'before:absolute before:inset-0 before:-z-1 before:bg-[radial-gradient(ellipse_at_84%_20%,rgb(255_255_255/0.45),transparent_60%)] dark:before:opacity-20';

/** The thing at the right edge. Wide things run over their ground, narrow ones stand on it whole. */
export function Tile({
	thing,
	ground,
	done,
	gone,
}: {
	thing: Thing;
	ground: string | null;
	done: boolean;
	/** Deleted; the row leads nowhere and its picture fades. */
	gone: boolean;
}) {
	const wide = thingRatio(thing) > 1.15;
	return (
		<span aria-hidden className={cn('relative shrink-0 self-center', gone && 'opacity-45')}>
			<span
				className={cn(
					'flex size-[72px] items-center justify-center overflow-hidden rounded-[22px]',
					ground,
				)}
				style={ground ? undefined : { background: thingTone(thing) }}
			>
				<ThingPhoto
					thing={thing}
					box={82}
					className="thing-shadow rotate-6"
					{...(!wide && { style: { width: 64, height: 64 } })}
				/>
			</span>
			{done && (
				<span className="absolute -bottom-1 -left-1.5 flex size-6 items-center justify-center rounded-full border-3 border-background bg-foreground text-background">
					<Check className="size-3" strokeWidth={3.5} />
				</span>
			)}
		</span>
	);
}

/** A checked cloth, for what has come home. */
export function Cloth({ style }: { style: CSSProperties }) {
	return <span aria-hidden className="story-cloth -z-1 dark:brightness-75" style={style} />;
}

/** Things side by side, to swipe through. */
export function Strip({
	bundle,
	shared,
	memberId,
	onGround = false,
}: {
	bundle: readonly BundleItem[];
	/** Several people brought it together, so each thing carries a face and a name. */
	shared: boolean;
	/** The reader. */
	memberId: string;
	/** The strip lies on a coloured picture instead of the page. */
	onGround?: boolean;
}) {
	const t = useTranslations('activity.feed');
	// Few things on a picture share its whole width and lie there large.
	const large = onGround && bundle.length < 4;
	return (
		<ul
			className={cn(
				'relative flex gap-2 overflow-x-auto py-1 [scrollbar-width:none]',
				!onGround && '-mr-5 pr-5',
			)}
		>
			{bundle.map(({ id, name, thing, href, by }) => {
				const picture = (
					<>
						<span
							aria-hidden
							className={cn(
								'relative flex items-center justify-center',
								onGround ? 'h-[104px]' : 'h-[76px]',
								!onGround && 'w-full rounded-[22px] bg-secondary',
							)}
						>
							{thing ? (
								<ThingPhoto
									thing={thing}
									box={large ? 116 : onGround ? 98 : 66}
									className={cn(onGround && 'thing-shadow')}
									style={{ maxHeight: onGround ? 100 : 68 }}
								/>
							) : (
								<ShoppingBasket className="size-8 opacity-60" strokeWidth={1.6} />
							)}
							{shared && (
								<MemberAvatar
									name={by.name}
									size={26}
									className={cn(
										'absolute border-2',
										onGround
											? '-right-1 -bottom-1.5 border-post-shopping'
											: 'right-1.5 bottom-1.5 border-background',
									)}
								/>
							)}
						</span>
						<span className="w-full text-center text-meta leading-tight font-semibold">
							<span className="line-clamp-2 [overflow-wrap:anywhere]">{name}</span>
							{shared && (
								<span
									className={cn(
										'block truncate text-xs font-normal',
										!onGround && 'text-muted-foreground',
									)}
								>
									{by.id === memberId ? t('you') : by.name}
								</span>
							)}
						</span>
					</>
				);
				const tile = cn('flex flex-col items-center gap-2 rounded-2xl', PRESS);
				return (
					<li
						key={id}
						className={cn(
							'flex-1 shrink-0',
							onGround ? 'min-w-[6rem]' : 'min-w-[5.75rem] max-w-[7.25rem]',
						)}
					>
						{href ? (
							<Link href={href} className={tile}>
								{picture}
							</Link>
						) : (
							<span className={tile}>{picture}</span>
						)}
					</li>
				);
			})}
		</ul>
	);
}

/** Fixed costs one below the other. The amounts are never added up: their intervals differ. */
export function CostRows({
	bundle,
	shared,
	memberId,
}: {
	bundle: readonly BundleItem[];
	shared: boolean;
	memberId: string;
}) {
	const t = useTranslations('activity.feed');
	const locale = useLocale() as Locale;
	return (
		<ul className="@container">
			{bundle.map(({ id, name, thing, href, by, amountCents, currency = 'EUR' }) => {
				const row = (
					<>
						{shared ? (
							<MemberAvatar name={by.name} size={36} />
						) : (
							<ThingTile thing={thing} size={40} />
						)}
						<span className="min-w-[min(100%,6rem)] flex-1">
							<span className="block font-semibold hyphens-auto [overflow-wrap:anywhere] [-webkit-hyphenate-limit-after:3] [-webkit-hyphenate-limit-before:4] [hyphenate-limit-chars:8_4_3]">
								{name}
							</span>
							{shared && (
								<span className="block text-meta text-muted-foreground">
									{t('by', { self: by.id === memberId ? 'yes' : 'no', name: by.name })}
								</span>
							)}
						</span>
						{amountCents !== undefined && (
							<span className="ml-auto font-semibold">
								{formatEuroCents(amountCents, currency, { locale })}
							</span>
						)}
					</>
				);
				const layout = 'flex min-h-14 flex-wrap items-center gap-x-3.5 rounded-xl py-1.5 text-body';
				return (
					<li
						key={id}
						className={cn(
							shared &&
								'relative not-last:after:absolute not-last:after:top-[calc(50%+22px)] not-last:after:left-[17px] not-last:after:h-3 not-last:after:w-0.5 not-last:after:rounded-full not-last:after:bg-border @max-[15rem]:not-last:after:hidden',
						)}
					>
						{href ? (
							<Link href={href} className={cn(layout, PRESS)}>
								{row}
							</Link>
						) : (
							<span className={layout}>{row}</span>
						)}
					</li>
				);
			})}
		</ul>
	);
}

/** An amount on its till receipt. */
export function Slip({
	amount,
	className,
	children,
}: {
	amount: string;
	className?: string;
	children: ReactNode;
}) {
	return (
		<div
			className={cn(
				'story-receipt relative z-1 flex flex-col px-4.5 py-5 text-[#17181a] dark:brightness-90',
				className,
			)}
		>
			{children}
			<span
				className="leading-none font-extrabold tracking-[-0.045em] whitespace-nowrap"
				// Enlarged text grows only as far as the slip still shows the whole amount.
				style={{
					fontSize: `clamp(min(1.25rem, ${Math.round(120 / amount.length)}cqw), ${Math.round(82 / amount.length)}cqw, 2.375rem)`,
				}}
			>
				{amount}
			</span>
		</div>
	);
}

/**
 * A receipt next to what it paid for. More money, more room; and the photo changes sides, so that
 * two of them never look the same.
 */
export function Receipt({
	cents,
	amount,
	thing,
	turn,
}: {
	cents: number;
	amount: string;
	thing: Thing | undefined;
	turn: number;
}) {
	const height = Math.round(132 + Math.min(1, (cents - 2500) / 7500) * 88);
	const photoLeft = turn % 2 === 1;
	return (
		<div
			className={cn(
				BLOCK,
				'flex items-center bg-post-expense px-4 py-3 @max-[15rem]:px-1.5',
				photoLeft && 'justify-end',
			)}
			style={{ minHeight: height }}
		>
			<Slip
				amount={amount}
				className={cn('@max-[10rem]:px-2', photoLeft ? 'rotate-3' : '-rotate-4')}
			>
				{null}
			</Slip>
			{thing && (
				<span
					aria-hidden
					className={cn(
						'absolute top-1/2 -translate-y-1/2 @max-[10rem]:hidden',
						photoLeft ? '-left-5 -rotate-6' : '-right-5 rotate-4',
					)}
				>
					<ThingPhoto thing={thing} box={Math.round(height * 1.12)} className="thing-shadow" />
				</span>
			)}
		</div>
	);
}
