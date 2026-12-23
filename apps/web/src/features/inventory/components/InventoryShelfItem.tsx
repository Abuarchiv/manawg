'use client';

import { useLocale, useTranslations } from 'next-intl';
import { formatDecimal } from '@/core/utils/amount';
import { useInventoryQuantity } from '@/features/inventory/hooks/use-inventory-quantity';
import type { InventoryItemDto, InventoryMutationItemDto } from '@/features/inventory/inventory';
import type { Locale } from '@/shared/i18n/locale';
import { cn } from '@/shared/lib/cn';
import { ListMark, type ShoppingMarks } from './ListMark';
import { QuantityStepper } from './QuantityStepper';
import { ShelfPhotos } from './Shelf';

export interface SupplyProps {
	item: InventoryItemDto;
	shareCode: string;
	memberId: string;
	marks: ShoppingMarks;
	onChanged: (item?: InventoryMutationItemDto, deletedId?: string) => void;
	onOpen: (item: InventoryItemDto) => void;
	/** Deep-link hit (?highlight=<id>): ring around the supply. */
	highlighted: boolean;
}

/** A supply that runs out: its things on the shelf, below them the stepper and the shopping list. */
export function InventoryShelfItem({
	item,
	shareCode,
	memberId,
	marks,
	onChanged,
	onOpen,
	highlighted,
	box,
}: SupplyProps & { box: number }) {
	const t = useTranslations('inventory');
	const locale = useLocale() as Locale;
	const { quantity, tap } = useInventoryQuantity({
		item,
		shareCode,
		memberId,
		onChanged,
		onGone: () => onChanged(undefined, item.id),
	});
	return (
		<li className="flex min-w-0 snap-start flex-col pl-5">
			<button
				type="button"
				id={`inventory-${item.id}`}
				data-inventory-item
				onClick={() => onOpen(item)}
				className={cn(
					'flex w-full min-w-0 flex-col rounded-2xl text-left outline-none focus-visible:ring-3 focus-visible:ring-ring motion-safe:[&>:first-child]:transition-transform motion-safe:[&>:first-child]:duration-150 motion-safe:active:[&>:first-child]:scale-[0.96]',
					highlighted && 'ring-3 ring-ring',
				)}
			>
				<ShelfPhotos
					name={item.name}
					quantity={quantity}
					threshold={item.threshold}
					box={box}
					className="origin-bottom"
				/>
				<span
					title={item.name}
					className="mt-6 line-clamp-2 text-body font-semibold break-words hyphens-auto"
				>
					{item.name}
				</span>
				<span className="text-meta break-words text-muted-foreground">
					{t('threshold', { amount: formatDecimal(item.threshold, locale) })}
				</span>
			</button>
			{/* Side by side when the supply has the board to itself. */}
			<div className="mt-auto flex flex-wrap items-center gap-x-4 pt-2.5">
				<QuantityStepper
					name={item.name}
					quantity={quantity}
					unit={item.unit}
					onStep={tap}
					withUnit
					className="max-w-40 min-w-34 flex-1"
				/>
				<ListMark item={item} marks={marks} />
			</div>
		</li>
	);
}
