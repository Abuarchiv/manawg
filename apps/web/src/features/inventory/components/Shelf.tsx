'use client';

import { useTranslations } from 'next-intl';
import { type CSSProperties, type ReactNode, type Ref, useState } from 'react';
import { ThingPhoto } from '@/components/ui/thing';
import { shelfFills } from '@/features/inventory/inventory';
import { cn } from '@/shared/lib/cn';
import { fitThing, groceryThing, type Thing, thingUrl } from '@/shared/things';
import styles from './shelf.module.css';

/** Space between the things and the upper edge of their wall. */
const HEADROOM = 22;
const photosHeight = (box: number) => Math.round(box * 1.04);

/** Upright containers: a cut-off photo reads as "half empty" here. Anything else stays whole. */
const DRAINING: ReadonlySet<Thing> = new Set<Thing>([
	'oil',
	'milk',
	'oatmilk',
	'juice',
	'water',
	'dishsoap',
	'detergent',
	'shampoo',
	'ketchup',
	'vinegar',
]);

/**
 * The stock as things standing next to each other; the gap up to the minimum is visible without
 * reading a number. The first one is always there in full colour, so the supply is recognised even
 * when nothing is left; a tag then says so.
 */
export function ShelfPhotos({
	name,
	quantity,
	threshold,
	box,
	single = false,
	className,
	ref,
}: {
	name: string;
	quantity: number;
	threshold: number;
	/** One photo for the whole stock, e.g. in a row. */
	single?: boolean;
	/** Photo size when the item stands alone; more things get a little smaller. */
	box: number;
	className?: string;
	ref?: Ref<HTMLSpanElement>;
}) {
	const t = useTranslations('inventory.shelf');
	const own = groceryThing(name);
	const thing = own ?? 'box';
	// One box says "something without a photo"; a row of boxes would say nothing more.
	const fills = own && !single ? shelfFills({ quantity, threshold }) : [1];
	const empty = quantity === 0;
	const size = Math.round(box * (fills.length > 3 ? 0.8 : fills.length > 2 ? 0.9 : 1));
	const { width } = fitThing(thing, size);
	// Only what is added later drops in; the first ones are there from the start.
	const [firstCount] = useState(fills.length);
	return (
		<span
			ref={ref}
			aria-hidden
			data-shelf-photos
			className={cn('relative isolate flex w-full min-w-0 items-end', className)}
			style={{ height: photosHeight(box) }}
		>
			{fills.map((fill, index) => {
				const level =
					empty && index === 0 ? 1 : fill === 0 || DRAINING.has(thing) ? fill : Math.ceil(fill);
				return (
					<span
						// biome-ignore lint/suspicious/noArrayIndexKey: the place on the shelf is the identity.
						key={index}
						className={cn(
							'relative flex min-w-0',
							!single && level > 0 && styles.standing,
							index >= firstCount && styles.arriving,
						)}
						// Too many for the width: all places but the last shrink, so the photos overlap.
						style={{
							flex: `0 ${index < fills.length - 1 ? 1 : 0} ${width + 4}px`,
							zIndex: fills.length - index,
						}}
					>
						{level < 1 && <Gap thing={thing} box={size} />}
						{/* Stays mounted when it is used up, so the thing drains away and fills up again. */}
						<ThingPhoto
							thing={thing}
							box={size}
							className={cn(
								'motion-safe:transition-[clip-path] motion-safe:duration-300',
								level < 1 && 'absolute bottom-0 left-0',
							)}
							style={{ clipPath: `inset(${Math.round((1 - level) * 100)}% 0 0 0)` }}
						/>
						{empty && !single && index === 0 && (
							// On the edge of the board like a price tag, so it hides nothing.
							<span className="absolute -bottom-4.5 left-0 -rotate-4 rounded-md bg-[#17181a] px-2 py-0.5 text-meta font-bold whitespace-nowrap text-white shadow-md motion-safe:animate-in motion-safe:zoom-in-50 motion-safe:duration-200">
								{t('empty')}
							</span>
						)}
					</span>
				);
			})}
		</span>
	);
}

/** The outline of a missing thing on the wall; the thin edge keeps overlapping ones apart. */
function Gap({ thing, box }: { thing: Thing; box: number }) {
	const mask = `url(${thingUrl(thing)}) 0 0 / 100% 100%`;
	return (
		<span className="shrink-0 drop-shadow-[1.5px_0_0_var(--wall)]">
			<span className={styles.gap} style={{ ...fitThing(thing, box), mask, WebkitMask: mask }} />
		</span>
	);
}

const wallHeight = (box: number) =>
	({ '--wall-height': `${photosHeight(box) + HEADROOM}px` }) as CSSProperties;

/** A field of the shelf; it holds everything about its thing. */
export const SHELF_FIELD =
	'flex min-w-0 snap-start flex-col bg-secondary p-3.5 first:rounded-l-[1.75rem] last:rounded-r-[1.75rem]';

/**
 * The things side by side as one strip of fields. Two share the width; with more, the next one
 * looks in from the right and the strip is swiped along like a real shelf.
 */
export function Shelf({
	columns = 'grid-cols-none auto-cols-[minmax(max(min(9.25rem,90vw),44%),1fr)]',
	children,
}: {
	columns?: string;
	children: ReactNode;
}) {
	return (
		<ul
			className={cn(
				'-mx-5 grid snap-x scroll-px-5 grid-flow-col gap-0.5 overflow-x-auto overscroll-x-contain px-5 [scrollbar-width:none]',
				columns,
				styles.wall,
			)}
		>
			{children}
		</ul>
	);
}

/** A single board as wide as the sheet, for the item it is about. */
export function ShelfStage({
	box,
	children,
	className,
}: {
	box: number;
	children: ReactNode;
	className?: string;
}) {
	return (
		<div
			className={cn('-mx-5 px-5 pb-6.5', styles.wall, styles.band, className)}
			style={{ ...wallHeight(box), paddingTop: HEADROOM }}
		>
			{children}
		</div>
	);
}
