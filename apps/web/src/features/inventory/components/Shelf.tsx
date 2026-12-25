'use client';

import { useLocale, useTranslations } from 'next-intl';
import { type ReactNode, type Ref, useState } from 'react';
import { ThingPhoto } from '@/components/ui/thing';
import { shelfCount } from '@/features/inventory/inventory';
import type { Locale } from '@/shared/i18n/locale';
import { cn } from '@/shared/lib/cn';
import { fitThing, groceryThing } from '@/shared/things';
import styles from './shelf.module.css';

/** Space above the things. */
const HEADROOM = 22;
const photosHeight = (box: number) => Math.round(box * 1.04);

/** The stock as things standing next to each other. One is always there, with a tag when it is used up. */
export function ShelfPhotos({
	name,
	quantity,
	box,
	single = false,
	className,
	ref,
}: {
	name: string;
	quantity: number;
	/** One photo for the whole stock, e.g. in a row. */
	single?: boolean;
	/** Photo size when the item stands alone; more things get a little smaller. */
	box: number;
	className?: string;
	ref?: Ref<HTMLSpanElement>;
}) {
	const locale = useLocale() as Locale;
	const t = useTranslations('inventory.shelf');
	const own = groceryThing(name, locale);
	const thing = own ?? 'box';
	// One box says "something without a photo"; a row of boxes would say nothing more.
	const count = own && !single ? shelfCount(quantity) : 1;
	const empty = quantity === 0;
	const size = Math.round(box * (count > 3 ? 0.8 : count > 2 ? 0.9 : 1));
	const { width } = fitThing(thing, size);
	// Only what is added later drops in; the first ones are there from the start.
	const [firstCount] = useState(count);
	return (
		<span
			ref={ref}
			aria-hidden
			data-shelf-photos
			className={cn('relative isolate flex w-full min-w-0 items-end', className)}
			style={{ height: photosHeight(box) }}
		>
			{Array.from({ length: count }, (_, index) => (
				<span
					// biome-ignore lint/suspicious/noArrayIndexKey: the place on the shelf is the identity.
					key={index}
					className={cn(
						'relative flex min-w-0',
						!single && styles.standing,
						index >= firstCount && styles.arriving,
					)}
					// Too many for the width: all places but the last shrink, so the photos overlap.
					style={{
						flex: `0 ${index < count - 1 ? 1 : 0} ${width + 4}px`,
						zIndex: count - index,
					}}
				>
					<ThingPhoto thing={thing} box={size} />
					{empty && !single && (
						// Below the photo, so it hides nothing.
						<span className="absolute -bottom-4.5 left-0 rounded-md bg-[#17181a] px-2 py-0.5 text-meta font-bold whitespace-nowrap text-white shadow-md motion-safe:animate-in motion-safe:zoom-in-50 motion-safe:duration-200">
							{t('empty')}
						</span>
					)}
				</span>
			))}
		</span>
	);
}

/** A place on the shelf; it holds everything about its thing. */
export const SHELF_FIELD = 'flex min-w-0 snap-start flex-col';

/**
 * The things side by side. Two share the width; with more, the next one
 * looks in from the right and the strip is swiped along like a real shelf.
 */
export function Shelf({
	columns = 'grid-cols-none auto-cols-[max(min(9.25rem,100%),calc((100%-1rem)/2))]',
	children,
}: {
	columns?: string;
	children: ReactNode;
}) {
	return (
		<ul
			className={cn(
				'-mx-5 grid snap-x scroll-px-5 grid-flow-col gap-x-4 gap-y-2 overflow-x-auto overscroll-x-contain px-5 [scrollbar-width:none]',
				columns,
				styles.wall,
			)}
		>
			{children}
		</ul>
	);
}

/** The ground for the item a sheet is about. */
export function ShelfStage({ children }: { children: ReactNode }) {
	return (
		<div className={cn('mb-4 shrink-0 px-5 pb-4', styles.wall)} style={{ paddingTop: HEADROOM }}>
			{children}
		</div>
	);
}
