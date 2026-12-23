'use client';

import { useTranslations } from 'next-intl';
import { ListPlusIcon, PencilIcon } from '@/components/ui/icons';
import { SwipeRow } from '@/components/wg/SwipeRow';
import { useInventoryQuantity } from '@/features/inventory/hooks/use-inventory-quantity';
import { type InventoryItemDto, normalizeForMatch } from '@/features/inventory/inventory';
import { useQuantityText } from '@/features/inventory/use-quantity-text';
import { cn } from '@/shared/lib/cn';
import type { SupplyProps } from './InventoryShelfItem';
import { ListedBy } from './ListMark';
import { QuantityStepper } from './QuantityStepper';
import { ShelfPhotos } from './Shelf';

/**
 * A supply that is well stocked: a plain row with the stepper on the right. A swipe to the right
 * puts it on the shopping list anyway, to the left opens the form; both are in its sheet as well.
 */
export function InventoryRow({
	item,
	shareCode,
	memberId,
	marks,
	onChanged,
	onOpen,
	onEdit,
	highlighted,
}: SupplyProps & { onEdit: (item: InventoryItemDto) => void }) {
	const t = useTranslations('inventory');
	const quantityText = useQuantityText();
	const { quantity, tap } = useInventoryQuantity({
		item,
		shareCode,
		memberId,
		onChanged,
		onGone: () => onChanged(undefined, item.id),
	});
	const listedBy = marks.listed?.get(normalizeForMatch(item.name));
	return (
		<li>
			<SwipeRow
				right={
					marks.listed && listedBy === undefined
						? { icon: ListPlusIcon, label: t('shelf.add'), onCommit: () => marks.addToList(item) }
						: undefined
				}
				left={{ icon: PencilIcon, label: t('sheet.edit'), onCommit: () => onEdit(item) }}
			>
				<div
					className={cn(
						'flex min-h-14.5 flex-wrap items-center justify-end gap-x-2 gap-y-1 px-5 py-1.5 transition-colors duration-200',
						highlighted && 'bg-lemon',
					)}
				>
					{/* The minimum width keeps eight letters on one line: with large text the stepper moves
					    below the name instead of breaking it. */}
					<button
						type="button"
						id={`inventory-${item.id}`}
						data-inventory-item
						onClick={() => onOpen(item)}
						className="relative flex min-h-14 min-w-[min(100%,calc(60px+8ch))] flex-1 items-center gap-3 rounded-2xl text-left outline-none focus-visible:ring-3 focus-visible:ring-ring motion-safe:transition-transform motion-safe:duration-150 motion-safe:active:scale-[0.97]"
					>
						<ShelfPhotos
							single
							name={item.name}
							quantity={quantity}
							threshold={item.threshold}
							box={38}
							className="size-[46px]! shrink-0 items-center justify-center rounded-[13px] bg-secondary"
						/>
						<span className="flex min-w-0 flex-1 flex-col gap-0.5">
							<span className="flex min-w-0 items-center gap-1.5">
								<span
									title={item.name}
									className="line-clamp-2 min-w-0 text-body font-semibold break-words hyphens-auto"
								>
									{item.name}
								</span>
								{listedBy !== undefined && (
									// On the narrowest phones it sits on the photo, so the name keeps its line.
									<ListedBy
										memberId={listedBy}
										className="max-[350px]:absolute max-[350px]:bottom-1 max-[350px]:left-3.5"
									/>
								)}
							</span>
							<span className="text-meta text-balance break-words text-muted-foreground">
								{t('threshold', { amount: quantityText(item.threshold, item.unit) })}
							</span>
						</span>
					</button>
					<QuantityStepper name={item.name} quantity={quantity} unit={item.unit} onStep={tap} />
				</div>
			</SwipeRow>
		</li>
	);
}
