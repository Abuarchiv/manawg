'use client';

import { useTranslations } from 'next-intl';
import { memo, type ReactNode, useRef, useState } from 'react';
import { Spinner } from '@/components/ui/spinner';
import { MemberAvatar } from '@/components/wg/MemberAvatar';
import { useWg } from '@/components/wg/WgContextProvider';
import { ShoppingCheck } from '@/features/shopping/components/ShoppingCheck';
import { ShoppingItemSheet } from '@/features/shopping/components/ShoppingItemSheet';
import type { ShoppingItem } from '@/features/shopping/components/shopping-types';
import type { EditShoppingItem } from '@/features/shopping/hooks/use-shopping-edit';
import type { Message } from '@/shared/i18n/message';
import { cn } from '@/shared/lib/cn';
import { haptic } from '@/shared/lib/haptics';
import type { MemberInfo } from '@/shared/lib/member-types';
import { dropIntoCart } from './fly-photo';
import { GroceryPhoto } from './GroceryPhoto';
import styles from './shopping.module.css';

/** See `.cart` in the styles. */
const CART_OPEN_MS = 300;

export interface ShoppingRowProps {
	item: ShoppingItem;
	adder: MemberInfo;
	buyer: MemberInfo | null;
	pending: boolean;
	/** A tick waits in the offline queue, so the row cannot be ticked again before. */
	queued: boolean;
	/** The server does not know the item, or its last change, yet. */
	unsent: boolean;
	onToggle: (item: ShoppingItem) => void;
	onRemove: (id: string, itemName: string) => Promise<unknown>;
	onEdit: EditShoppingItem;
	removeError: Message | null;
	highlighted: boolean;
	shareCode: string;
	canRemove: boolean;
}

/** Second line of a row: what the row waits for, otherwise the amount. */
export function RowDetail({
	pending,
	unsent,
	children,
}: Pick<ShoppingRowProps, 'pending' | 'unsent'> & { children?: ReactNode }) {
	const t = useTranslations('shopping.row');
	if (pending) {
		return (
			<output aria-live="polite" className="inline-flex items-center gap-1.5">
				<Spinner aria-hidden className="size-3" />
				{t('saving')}
			</output>
		);
	}
	return unsent ? <output aria-live="polite">{t('sentLater')}</output> : children;
}

/** Three across a phone; large text takes one away before a name breaks. */
export const ITEM_GRID =
	'grid grid-cols-[repeat(auto-fill,minmax(max(5.5rem,calc((100%-1rem)/3)),1fr))] gap-x-2 gap-y-3';
/** Optical size of the photo in it. */
export const ITEM_BOX = 96;
export const ITEM_PHOTO = 'aspect-square w-full rounded-2xl';

/**
 * An item on the open list as a picture with the face of whoever put it there. A tap on the picture ticks it off, a tap on the name opens
 * its sheet. A ticked item stays until it is `leaving`, then goes and calls `onSettled`.
 */
export const ShoppingItemTile = memo(function ShoppingItemTile({
	leaving,
	onSettled,
	...row
}: ShoppingRowProps & {
	/** Ticked off and about to go. */
	leaving: boolean;
	onSettled: (id: string) => void;
}) {
	const { item, adder, pending, queued, unsent, highlighted, onToggle } = row;
	const t = useTranslations('shopping.row');
	const { identity, members } = useWg();
	const ticked = item.boughtAt !== null;
	const tileRef = useRef<HTMLLIElement>(null);
	const photoRef = useRef<HTMLSpanElement>(null);
	const [sheetOpen, setSheetOpen] = useState(false);

	function toggle(): void {
		if (!ticked) {
			haptic('light');
			dropIntoCart(photoRef.current?.querySelector('img, [data-no-photo]'));
			// The first tick opens the cart, which may then cover the item that was just ticked.
			window.setTimeout(
				() => tileRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }),
				CART_OPEN_MS,
			);
		}
		onToggle(item);
	}

	return (
		<li
			ref={tileRef}
			data-shopping-row
			id={`shopping-${item.id}`}
			aria-busy={pending}
			className={cn(
				'flex min-w-0 scroll-mt-24 flex-col motion-safe:animate-in motion-safe:fade-in motion-safe:zoom-in-90 motion-safe:duration-200',

				highlighted && 'rounded-2xl ring-3 ring-ring',
				ticked && leaving && styles.leave,
			)}
			onAnimationEnd={(event) => {
				if (event.target !== event.currentTarget || !leaving) return;
				// Keyboard users go on with the next item instead of starting at the top of the page.
				if (event.currentTarget.contains(document.activeElement)) {
					const next =
						event.currentTarget.nextElementSibling ?? event.currentTarget.previousElementSibling;
					next?.querySelector<HTMLElement>('[role="checkbox"]')?.focus({ preventScroll: true });
				}
				onSettled(item.id);
			}}
		>
			<div
				className={cn(
					ITEM_PHOTO,
					'relative grid place-items-center transition-[scale,background-color] duration-150 motion-safe:has-[[role=checkbox]:active]:scale-[0.95]',
					ticked && 'bg-brand',
				)}
			>
				<span
					ref={photoRef}
					className={cn(
						'col-start-1 row-start-1 flex transition-opacity duration-200 max-[350px]:scale-85',
						ticked && 'opacity-40',
					)}
				>
					<GroceryPhoto name={item.name} box={ITEM_BOX} />
				</span>
				{members.length > 1 && (
					<>
						<span className="sr-only">
							{t('addedBy', {
								who: item.addedByMemberId === identity.memberId ? 'self' : 'other',
								name: adder.name,
							})}
						</span>
						<MemberAvatar name={adder.name} size={20} className="absolute bottom-1 left-1" />
					</>
				)}
				{/* The tap area reaches over the whole picture and half of the gap around it. */}
				<ShoppingCheck
					item={item}
					disabled={pending || queued}
					onToggle={toggle}
					className="static z-1 col-start-1 row-start-1 m-1 size-[24px] data-checked:border-on-brand data-checked:bg-on-brand data-checked:text-brand self-start justify-self-end after:-inset-x-1 after:-top-1 after:bottom-0 motion-safe:active:scale-none"
				/>
			</div>
			<ShoppingItemSheet
				{...row}
				open={sheetOpen}
				onOpenChange={setSheetOpen}
				onToggle={toggle}
				trigger={
					<button
						type="button"
						tabIndex={0}
						className="flex min-h-11 w-full min-w-0 flex-1 flex-col rounded-lg pt-1.5 pb-1 text-center text-sm leading-tight outline-none focus-visible:ring-3 focus-visible:ring-ring focus-visible:ring-inset active:opacity-60"
					/>
				}
			>
				<span
					data-slot="item-title"
					className={cn(
						'line-clamp-2 font-semibold hyphens-auto [overflow-wrap:anywhere]',
						ticked && 'line-through',
					)}
				>
					{item.name}
				</span>
				<span className="line-clamp-1 text-xs leading-snug text-muted-foreground empty:hidden">
					<RowDetail pending={pending} unsent={unsent}>
						{item.quantity}
					</RowDetail>
				</span>
			</ShoppingItemSheet>
		</li>
	);
});
