'use client';

import { useTranslations } from 'next-intl';
import { type ReactNode, useCallback, useState } from 'react';
import { Button } from '@/components/ui/button';
import { useSettledGroups } from '@/features/inventory/hooks/use-settled-groups';
import {
	groupItemsByCategory,
	INVENTORY_CATEGORIES,
	type InventoryItemDto,
	type InventoryMutationItemDto,
	normalizeForMatch,
} from '@/features/inventory/inventory';
import { InventoryFormDrawer } from './InventoryFormDrawer';
import { InventoryItemSheet } from './InventoryItemSheet';
import { InventoryRow } from './InventoryRow';
import type { ShoppingMarks } from './ListMark';
import { QuickRestockSheet } from './QuickRestockSheet';
import { StarterShelf } from './StarterShelf';
import { QUICK_RESTOCK_ID } from './shelf-motion';

interface InventoryListProps {
	items: InventoryItemDto[];
	shareCode: string;
	memberId: string;
	marks: ShoppingMarks;
	onChanged: (item?: InventoryMutationItemDto, deletedId?: string) => void;
	addOpen: boolean;
	onAddOpenChange: (open: boolean) => void;
	highlightedId?: string | null;
}

/** One loud shelf with what runs out, plain rows by category below it. */
export function InventoryList({
	items,
	shareCode,
	memberId,
	marks,
	onChanged,
	addOpen,
	onAddOpenChange: setAddOpen,
	highlightedId = null,
}: InventoryListProps) {
	const t = useTranslations('inventory');
	const [quickOpen, setQuickOpen] = useState(false);
	// Both stay set while their sheet closes.
	const [selected, setSelected] = useState<InventoryItemDto | null>(null);
	const [sheetOpen, setSheetOpen] = useState(false);
	const [editing, setEditing] = useState<InventoryItemDto | null>(null);
	const [editOpen, setEditOpen] = useState(false);
	const closeSheet = useCallback(() => setSheetOpen(false), []);
	const live = items.find((item) => item.id === selected?.id);
	// The usual things stay on offer for this visit, so several can be put up in a row.
	const [startedEmpty] = useState(items.length === 0);

	const { low, rest } = useSettledGroups(items, sheetOpen || quickOpen || editOpen);
	const allListed =
		low.length > 1 && low.every(({ name }) => marks.listed?.has(normalizeForMatch(name)));
	const grouped = groupItemsByCategory(rest);
	const categories = INVENTORY_CATEGORIES.filter((category) => grouped[category].length > 0);
	const canRestock = low.length > 0 || items.some((item) => item.decrementCount30d > 0);
	const quickButton = canRestock && (
		<Button
			id={QUICK_RESTOCK_ID}
			type="button"
			variant="secondary"
			className="min-h-11"
			onClick={() => setQuickOpen(true)}
		>
			{t('quick.title')}
		</Button>
	);

	const supply = (item: InventoryItemDto) => ({
		item,
		shareCode,
		memberId,
		marks,
		onChanged,
		highlighted: item.id === highlightedId,
		onOpen: (opened: InventoryItemDto) => {
			setSelected(opened);
			setSheetOpen(true);
		},
		onEdit: (edited: InventoryItemDto) => {
			setEditing(edited);
			setEditOpen(true);
		},
	});

	return (
		<>
			<div className="flex flex-col gap-6">
				{(startedEmpty || items.length === 0) && (
					<StarterShelf
						items={items}
						shareCode={shareCode}
						memberId={memberId}
						onAdded={onChanged}
					/>
				)}
				{low.length > 0 && (
					<section aria-labelledby="inventory-low" className="flex flex-col gap-1.5">
						<SectionBar id="inventory-low" title={t('list.low')} action={quickButton} />
						{allListed && (
							<p className="-mt-1.5 text-meta text-muted-foreground">{t('list.allListed')}</p>
						)}
						<ul className="-mx-5 flex flex-col">
							{low.map((item) => (
								<InventoryRow key={item.id} {...supply(item)} low allListed={allListed} />
							))}
						</ul>
					</section>
				)}
				{categories.map((category, index) => (
					<section
						key={category}
						aria-labelledby={`inventory-${category}`}
						className="flex flex-col gap-1.5"
					>
						<SectionBar
							id={`inventory-${category}`}
							title={t(`categories.${category}`)}
							action={index === 0 && low.length === 0 && quickButton}
						/>
						<ul className="-mx-5 flex flex-col">
							{grouped[category].map((item) => (
								<InventoryRow key={item.id} {...supply(item)} />
							))}
						</ul>
					</section>
				))}
			</div>

			<InventoryItemSheet
				item={live ?? selected}
				open={sheetOpen}
				gone={!live}
				items={items}
				shareCode={shareCode}
				memberId={memberId}
				marks={marks}
				onClose={closeSheet}
				onChanged={onChanged}
			/>
			<InventoryFormDrawer
				open={addOpen}
				shareCode={shareCode}
				memberId={memberId}
				items={items}
				onClose={() => setAddOpen(false)}
				onSaved={onChanged}
			/>
			<InventoryFormDrawer
				open={editOpen}
				initial={editing}
				shareCode={shareCode}
				memberId={memberId}
				items={items}
				onClose={() => setEditOpen(false)}
				onSaved={onChanged}
			/>
			<QuickRestockSheet
				open={quickOpen}
				items={items}
				shareCode={shareCode}
				memberId={memberId}
				onClose={() => setQuickOpen(false)}
				onChanged={onChanged}
			/>
		</>
	);
}

function SectionBar({ id, title, action }: { id: string; title: string; action: ReactNode }) {
	return (
		<div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
			<h2 id={id}>{title}</h2>
			{action}
		</div>
	);
}
