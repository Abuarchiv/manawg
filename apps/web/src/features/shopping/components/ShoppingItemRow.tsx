'use client';

import { useTranslations } from 'next-intl';
import { memo, type ReactNode, useRef, useState } from 'react';
import { CheckIcon, PencilIcon } from '@/components/ui/icons';
import { Spinner } from '@/components/ui/spinner';
import { ThingTile } from '@/components/ui/thing';
import { MemberAvatar } from '@/components/wg/MemberAvatar';
import { SwipeRow } from '@/components/wg/SwipeRow';
import { useWg } from '@/components/wg/WgContextProvider';
import { ShoppingCheck } from '@/features/shopping/components/ShoppingCheck';
import { ShoppingItemSheet } from '@/features/shopping/components/ShoppingItemSheet';
import type { ShoppingItem } from '@/features/shopping/components/shopping-types';
import type { EditShoppingItem } from '@/features/shopping/hooks/use-shopping-edit';
import type { Message } from '@/shared/i18n/message';
import { cn } from '@/shared/lib/cn';
import { haptic } from '@/shared/lib/haptics';
import type { MemberInfo } from '@/shared/lib/member-types';
import { groceryThing } from '@/shared/things';
import { dropIntoCart } from './fly-photo';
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

/**
 * An item on the open list. The right third ticks it off (made for one thumb), a swipe to the right
 * does the same, a tap on photo or name opens its sheet. A ticked row stays until it is `leaving`,
 * then folds away and calls `onSettled`.
 */
export const ShoppingItemRow = memo(function ShoppingItemRow({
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
	const blocked = pending || queued;
	const swipeable = !ticked && !blocked;
	const rowRef = useRef<HTMLLIElement>(null);
	const photoRef = useRef<HTMLSpanElement>(null);
	const [sheetOpen, setSheetOpen] = useState(false);
	const [swiped, setSwiped] = useState(false);

	function toggle(bySwipe = false): void {
		setSwiped(bySwipe);
		if (!ticked) {
			haptic('light');
			dropIntoCart(photoRef.current?.querySelector('img, [data-no-photo]'));
			// The first tick opens the cart, which may then cover the row that was just ticked.
			window.setTimeout(
				() => rowRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }),
				CART_OPEN_MS,
			);
		}
		onToggle(item);
	}

	return (
		<li
			ref={rowRef}
			className={cn(ticked && (leaving || swiped) && styles.leave, swiped && styles.swiped)}
			onAnimationEnd={(event) => {
				if (event.target !== event.currentTarget) return;
				// Keyboard users go on with the next item instead of starting at the top of the page.
				if (event.currentTarget.contains(document.activeElement)) {
					const next =
						event.currentTarget.nextElementSibling ?? event.currentTarget.previousElementSibling;
					next?.querySelector<HTMLElement>('[role="checkbox"]')?.focus({ preventScroll: true });
				}
				onSettled(item.id);
			}}
		>
			<SwipeRow
				right={
					swipeable
						? {
								icon: CheckIcon,
								label: t('swipeBought'),
								leaves: true,
								onCommit: () => toggle(true),
							}
						: undefined
				}
				left={
					swipeable
						? { icon: PencilIcon, label: t('swipeEdit'), onCommit: () => setSheetOpen(true) }
						: undefined
				}
			>
				<div
					data-shopping-row
					id={`shopping-${item.id}`}
					className={cn(
						'relative flex min-w-0 scroll-mt-24 flex-wrap items-center justify-end gap-x-3 px-[20px] transition-colors duration-200',
						highlighted && 'bg-lemon',
					)}
					aria-busy={pending}
				>
					<ShoppingItemSheet
						{...row}
						open={sheetOpen}
						onOpenChange={setSheetOpen}
						onToggle={() => toggle()}
						trigger={
							// The minimum width keeps ten letters of the name on one line: with large text the check
							// moves below instead of breaking a word.
							<button
								type="button"
								className="flex min-h-14 min-w-[calc(64px+10ch)] flex-1 items-center gap-3 rounded-2xl text-left text-base outline-none focus-visible:ring-3 focus-visible:ring-ring motion-safe:transition-transform motion-safe:duration-150 motion-safe:active:scale-[0.97]"
							/>
						}
					>
						<span
							ref={photoRef}
							className={cn(
								'flex shrink-0 transition-opacity duration-200',
								ticked && 'opacity-20',
							)}
						>
							<ThingTile thing={groceryThing(item.name)} size={46} />
						</span>
						<span className="flex min-w-0 flex-1 flex-col gap-0.5 py-2">
							<span
								data-slot="item-title"
								className={cn(
									'font-semibold hyphens-auto [overflow-wrap:break-word]',
									ticked && 'text-muted-foreground line-through',
								)}
							>
								{item.name}
							</span>
							<span className="text-sm text-muted-foreground empty:hidden">
								<RowDetail pending={pending} unsent={unsent}>
									{item.quantity}
								</RowDetail>
							</span>
						</span>
					</ShoppingItemSheet>
					<span
						data-slot="item-actions"
						className="flex shrink-0 items-center gap-6 py-2 max-[350px]:gap-4"
					>
						{members.length > 1 && (
							<>
								<MemberAvatar name={adder.name} size={28} />
								<span className="sr-only">
									{t('addedBy', {
										who: item.addedByMemberId === identity.memberId ? 'self' : 'other',
										name: adder.name,
									})}
								</span>
							</>
						)}
						<ShoppingCheck
							item={item}
							disabled={blocked}
							onToggle={() => toggle()}
							className="size-[28px] after:-inset-y-[18px] after:-right-5 after:-left-14"
						/>
					</span>
				</div>
			</SwipeRow>
		</li>
	);
});
