'use client';

import { useTranslations } from 'next-intl';
import { ListPlusIcon, PencilIcon } from '@/components/ui/icons';
import { SwipeRow } from '@/components/wg/SwipeRow';
import { useInventoryQuantity } from '@/features/inventory/hooks/use-inventory-quantity';
import {
	type InventoryItemDto,
	type InventoryMutationItemDto,
	normalizeForMatch,
} from '@/features/inventory/inventory';
import { cn } from '@/shared/lib/cn';
import { ListedBy, ListMark, type ShoppingMarks } from './ListMark';
import { QuantityStepper } from './QuantityStepper';
import { ShelfPhotos } from './Shelf';

/**
 * A supply: a plain row with the stepper on the right. What runs low has the way to the shopping
 * list below its name. A swipe to the right puts any of them on the list, to the left opens the
 * form; both are in its sheet as well.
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
	low = false,
	allListed = false,
}: {
	item: InventoryItemDto;
	shareCode: string;
	memberId: string;
	marks: ShoppingMarks;
	onChanged: (item?: InventoryMutationItemDto, deletedId?: string) => void;
	onOpen: (item: InventoryItemDto) => void;
	onEdit: (item: InventoryItemDto) => void;
	/** Deep-link hit (?highlight=<id>). */
	highlighted: boolean;
	low?: boolean;
	/** The heading above says it for every row; here it is only read out. */
	allListed?: boolean;
}) {
	const t = useTranslations('inventory');
	const { quantity, tap } = useInventoryQuantity({
		item,
		shareCode,
		memberId,
		onChanged,
		onGone: () => onChanged(undefined, item.id),
	});
	const listedBy = marks.listed?.get(normalizeForMatch(item.name));
	const offered = low && marks.listed !== undefined && listedBy === undefined;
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
						'flex min-h-13 flex-wrap items-center justify-end gap-x-2 gap-y-1 px-5 py-1.5 transition-colors duration-200',
						highlighted && 'bg-brand-soft',
					)}
				>
					{/* The minimum width keeps eight letters on one line: with large text the stepper moves
					    below the name instead of breaking it. */}
					<div className="flex min-w-[min(100%,calc(52px+8ch))] flex-1 flex-col">
						<button
							type="button"
							tabIndex={0}
							id={`inventory-${item.id}`}
							data-inventory-item
							onClick={() => onOpen(item)}
							className={cn(
								'relative flex w-full min-w-0 items-center gap-3 rounded-2xl text-left outline-none focus-visible:ring-3 focus-visible:ring-ring motion-safe:transition-transform motion-safe:duration-150 motion-safe:active:scale-[0.97]',
								// The offer follows close below; the name keeps its 44 px to tap.
								'min-h-12',
								offered && '-mt-1.5',
							)}
						>
							<ShelfPhotos
								single
								name={item.name}
								quantity={quantity}
								box={40}
								className="size-10! shrink-0 items-center justify-center"
							/>
							<span className="flex min-w-0 flex-1 flex-col gap-0.5">
								<span
									title={item.name}
									className="line-clamp-2 min-w-0 text-body font-semibold break-words hyphens-auto"
								>
									{item.name}
								</span>
								{listedBy !== undefined && (
									<span className={allListed ? 'sr-only' : 'contents'}>
										<ListedBy memberId={listedBy} />
									</span>
								)}
							</span>
						</button>
						{low && <ListMark item={item} marks={marks} className="ml-10 min-h-9 self-start" />}
					</div>
					<QuantityStepper
						name={item.name}
						quantity={quantity}
						unit={item.unit}
						onStep={tap}
						className="w-35 max-w-full max-[350px]:w-32"
					/>
				</div>
			</SwipeRow>
		</li>
	);
}
