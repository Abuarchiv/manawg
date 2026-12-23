'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { CheckIcon, PlusIcon } from '@/components/ui/icons';
import { Skeleton } from '@/components/ui/skeleton';
import { type Message, useMessage } from '@/shared/i18n/message';
import { cn } from '@/shared/lib/cn';
import { haptic } from '@/shared/lib/haptics';
import { groceryThing } from '@/shared/things';
import { landOnTable } from './fly-photo';
import { GroceryPhoto } from './GroceryPhoto';
import { seat } from './seats';

const SHELF_TILES = 4;
/** Four across a phone; on a narrow one, or with large text, the row scrolls sideways. */
const TILES =
	'-mx-5 -my-1 grid auto-cols-[max(4.5rem,calc((100%-1.875rem)/4))] grid-flow-col justify-start gap-2.5 overflow-x-auto px-5 py-1 [scrollbar-width:none]';
const TILE = 'aspect-square rounded-[22px]';
const SHELF = 'flex flex-col gap-2.5';
/** A tapped tile keeps its check at least this long, then the next suggestion takes its place. */
const ADDED_MS = 900;
/** The ground belongs to the place, so a new suggestion does not change the colours of the row. */
const GROUNDS = [
	'bg-[#ffe5a4] dark:bg-[#5d4c1c]',
	'bg-[#f8c6d0] dark:bg-[#5b3038]',
	'bg-[#d2edc5] dark:bg-[#34502a]',
	'bg-[#c4e0fb] dark:bg-[#2b4260]',
];

/** Holds the place of the shelf, so the list below does not move under the finger. */
export function ShelfSkeleton() {
	return (
		<div aria-hidden className={SHELF}>
			<Skeleton className="my-1 h-5 w-40" />
			<div className={TILES}>
				{GROUNDS.map((ground) => (
					<div key={ground} className="flex flex-col gap-1.5">
						<Skeleton className={TILE} />
						<Skeleton className="h-4 w-12" />
					</div>
				))}
			</div>
		</div>
	);
}

/** With the keyboard, a tile may not end up beside the page or under the fixed bar at the bottom. */
function reveal(tile: HTMLElement): void {
	const bar = document.querySelector('[data-page-primary-action]');
	if (!bar || !tile.matches(':focus-visible')) return;
	const covered = tile.getBoundingClientRect().bottom > bar.getBoundingClientRect().top;
	tile.scrollIntoView({ block: covered ? 'start' : 'nearest', inline: 'nearest' });
}

export interface Shelf {
	label: Message;
	names: string[];
	/** Those among them that run low, when the label does not say so for all. */
	low: ReadonlySet<string>;
}

/**
 * Four things that are often missing. The whole tile puts its thing on the list: the photo jumps
 * onto the table above, the plus turns into a check, then the next suggestion takes the place.
 */
export function SuggestionShelf({
	label,
	names,
	low,
	onAdd,
}: Shelf & {
	/** Settles once the item is saved, or could not be. */
	onAdd: (name: string) => Promise<void>;
}) {
	const t = useTranslations('shopping.suggestions');
	const render = useMessage();
	const [added, setAdded] = useState<readonly string[]>([]);
	const [kept, setKept] = useState<readonly (string | undefined)[]>(() =>
		Array.from({ length: SHELF_TILES }, () => undefined),
	);
	const tiles = seat(kept, {
		stays: (name) => added.includes(name) || names.includes(name),
		waiting: names,
	});
	if (tiles.some((name, index) => name !== kept[index])) setKept(tiles);

	function add(name: string, tile: HTMLElement): void {
		haptic('light');
		setAdded((current) => [...current, name]);
		void Promise.all([
			onAdd(name),
			new Promise((resolve) => window.setTimeout(resolve, ADDED_MS)),
		]).finally(() => setAdded((current) => current.filter((other) => other !== name)));
		// By then the item is on the list and its photo on the table.
		requestAnimationFrame(() =>
			landOnTable(tile.querySelector('img, [data-no-photo]'), groceryThing(name)),
		);
	}

	if (tiles.every((name) => name === undefined)) return null;
	return (
		<div className={SHELF}>
			<h2>{render(label)}</h2>
			<ul aria-label={render(label)} className={TILES}>
				{tiles.map((name, index) => {
					if (name === undefined) return null;
					const done = added.includes(name);
					return (
						// biome-ignore lint/suspicious/noArrayIndexKey: the place is the identity, so it keeps the focus.
						<li key={index} className="min-w-0">
							<button
								type="button"
								// Like all other buttons: without it, Safari skips the tile with Tab.
								tabIndex={0}
								onClick={(event) => {
									if (!done) add(name, event.currentTarget);
								}}
								onFocus={(event) => reveal(event.currentTarget)}
								aria-label={t('addAria', { name })}
								className="flex w-full min-w-0 scroll-mx-5 flex-col gap-1.5 rounded-3xl text-left text-sm leading-tight font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring motion-safe:transition-transform motion-safe:duration-150 motion-safe:active:scale-[0.95]"
							>
								<span className={cn('relative block w-full', TILE, GROUNDS[index])}>
									{/* Out of the flow: a tall bottle must not stretch its tile. */}
									<span
										key={name}
										className="absolute inset-0 flex items-center justify-center overflow-hidden rounded-[inherit] motion-safe:animate-in motion-safe:fade-in-0 motion-safe:zoom-in-75 motion-safe:duration-300"
									>
										<GroceryPhoto name={name} box={72} className="bg-transparent thing-shadow" />
									</span>
									<span
										className={cn(
											'absolute -right-0.5 -bottom-0.5 flex size-[28px] items-center justify-center rounded-full ring-3 ring-background transition-colors duration-150',
											done ? 'bg-yellow text-on-yellow' : 'bg-primary text-primary-foreground',
										)}
									>
										{done ? (
											<CheckIcon
												aria-hidden
												className="size-[17px] motion-safe:animate-in motion-safe:zoom-in-50 motion-safe:duration-200"
												strokeWidth={3}
											/>
										) : (
											<PlusIcon aria-hidden className="size-[17px]" />
										)}
									</span>
								</span>
								<span className="line-clamp-2 w-full hyphens-auto [overflow-wrap:break-word]">
									{name}
								</span>
								{low.has(name) && (
									<span className="-mt-1 text-xs font-normal text-muted-foreground">
										{t('lowStock')}
									</span>
								)}
							</button>
						</li>
					);
				})}
			</ul>
		</div>
	);
}
