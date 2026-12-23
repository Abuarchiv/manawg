'use client';

import { useTranslations } from 'next-intl';
import { type ReactNode, useState } from 'react';
import { Stage } from '@/components/wg/Stage';
import { cn } from '@/shared/lib/cn';
import type { Thing } from '@/shared/things';
import { COUNT_ATTRIBUTE } from './fly-photo';
import { StillLife } from './StillLife';
import { setTable, TABLE_SEATS, thingsOf } from './seats';
import styles from './shopping.module.css';
import type { ShoppingItem } from './shopping-types';

/** With large text the picture moves below the words. */
const PICTURE = '-mr-4 -mb-6 min-w-0 flex-1 self-end @max-[14rem]:basis-full';

/** The market table: orange ground with a checked cloth, the words on the left. */
export function MarketStage({ children, picture }: { children: ReactNode; picture?: ReactNode }) {
	return (
		<Stage ground="orange">
			<div aria-hidden className={styles.table}>
				<div className={styles.cloth} />
			</div>
			<div className="@container relative">
				<div className="flex min-h-37 gap-x-4 @max-[14rem]:flex-wrap">
					{children}
					{picture}
				</div>
			</div>
		</Stage>
	);
}

/** Words in place of the number. */
function StageText({ title, children }: { title: string; children?: ReactNode }) {
	return (
		<div aria-live="polite" className="flex w-44 min-w-0 flex-col gap-1.5 self-center pb-5">
			<p className="text-3xl font-extrabold text-balance">{title}</p>
			{children && <p className="text-body font-medium text-pretty">{children}</p>}
		</div>
	);
}

/**
 * Top of the shopping page: how much is still to buy, next to a table with exactly these things.
 * What gets ticked off leaves the table; once all is bought, it lies around the full bag.
 */
export function ShoppingStage({
	openCount,
	rows,
	purchases,
	hasItems,
	failed,
}: {
	openCount: number;
	/** Rows of the open list, including those just ticked off. */
	rows: readonly ShoppingItem[];
	/** What this member has just bought. */
	purchases: readonly ShoppingItem[];
	hasItems: boolean;
	/** Nothing could be loaded: how much is open is not known. */
	failed: boolean;
}) {
	const t = useTranslations('shopping.stage');
	// The new number rolls in from above when there is less to buy, from below when there is more.
	const [last, setLast] = useState({ count: openCount, step: 0 });
	if (last.count !== openCount) {
		setLast({ count: openCount, step: Math.sign(openCount - last.count) });
	}
	const [kept, setKept] = useState<readonly (Thing | undefined)[]>(() =>
		Array.from({ length: TABLE_SEATS }, () => undefined),
	);
	const seats = setTable(kept, rows);
	if (seats.some((thing, index) => thing !== kept[index])) setKept(seats);

	if (failed) {
		return (
			<MarketStage>
				<StageText title={t('failed')} />
			</MarketStage>
		);
	}
	if (rows.length > 0) {
		const open = thingsOf(rows.filter((item) => item.boughtAt === null));
		return (
			<MarketStage
				picture={
					<StillLife
						seats={seats}
						leaving={new Set(seats.filter((thing) => thing && !open.includes(thing)) as Thing[])}
						className={PICTURE}
					/>
				}
			>
				<p
					aria-live="polite"
					aria-atomic="true"
					className="flex max-w-[46%] min-w-0 flex-col self-center pb-5 @max-[14rem]:max-w-full"
				>
					<span className="-my-1 overflow-hidden py-1 text-[4.5rem] leading-[0.86] font-extrabold tracking-[-0.05em]">
						<span
							key={openCount}
							{...{ [COUNT_ATTRIBUTE]: '' }}
							className={cn(
								'inline-block motion-safe:duration-300',
								last.step > 0 && 'motion-safe:animate-in motion-safe:slide-in-from-bottom-16',
								last.step < 0 && 'motion-safe:animate-in motion-safe:slide-in-from-top-16',
							)}
						>
							{t('count', { count: openCount })}
						</span>
					</span>{' '}
					<span className="mt-1.5 text-lg leading-tight font-semibold [overflow-wrap:break-word]">
						{t('open', { count: openCount })}
					</span>
				</p>
			</MarketStage>
		);
	}
	if (hasItems) {
		return (
			<MarketStage
				picture={
					<StillLife
						bag
						seats={thingsOf(purchases).slice(0, 3)}
						className={cn(PICTURE, 'max-w-44 ml-auto')}
					/>
				}
			>
				<StageText title={t('allBought')}>
					{purchases.length > 0 ? t('byYou', { count: purchases.length }) : t('next')}
				</StageText>
			</MarketStage>
		);
	}
	return (
		<MarketStage picture={<StillLife seats={['plates']} className={PICTURE} />}>
			<StageText title={t('empty')}>{t('next')}</StageText>
		</MarketStage>
	);
}
