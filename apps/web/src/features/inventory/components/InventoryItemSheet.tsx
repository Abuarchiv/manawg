'use client';

import { ChevronRight, ListChecks, Minus, Plus, RotateCcw, ShoppingBag, Tag } from 'lucide-react';
import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Drawer, DrawerContent, DrawerFooter } from '@/components/ui/drawer';
import { Spinner } from '@/components/ui/spinner';
import { useToast } from '@/components/ui/Toast';
import { DetailRow } from '@/components/wg/DetailRow';
import { SheetBar } from '@/components/wg/SheetBar';
import { useConfirmDelete } from '@/core/hooks/use-confirm-delete';
import { apiFetch } from '@/core/infra/api-client';
import { formatDecimal } from '@/core/utils/amount';
import { useInventoryQuantity } from '@/features/inventory/hooks/use-inventory-quantity';
import {
	coerceCategory,
	type InventoryItemDto,
	type InventoryMutationItemDto,
	normalizeForMatch,
} from '@/features/inventory/inventory';
import { useQuantityText } from '@/features/inventory/use-quantity-text';
import type { Locale } from '@/shared/i18n/locale';
import { flyPhoto } from '@/shared/lib/photo-flight';
import { InventoryFormDrawer } from './InventoryFormDrawer';
import { ListedBy, type ShoppingMarks } from './ListMark';
import { ShelfPhotos, ShelfStage } from './Shelf';
import { hop, photoOf, useRoll } from './shelf-motion';

interface InventoryItemSheetProps {
	/** Stays set while the sheet closes, so its content does not vanish mid-animation. */
	item: InventoryItemDto | null;
	open: boolean;
	/** The item has left the list (removed here or by a housemate). */
	gone: boolean;
	/** All items, for the duplicate-name hint in the form. */
	items: InventoryItemDto[];
	shareCode: string;
	memberId: string;
	marks: ShoppingMarks;
	onClose: () => void;
	onChanged: (item?: InventoryMutationItemDto, deletedId?: string) => void;
}

/** One supply: its stock with a stepper, the facts, and the way onto the shopping list. */
export function InventoryItemSheet({ open, onClose, item, ...rest }: InventoryItemSheetProps) {
	return (
		<Drawer
			open={open}
			onOpenChange={(next) => {
				if (!next) onClose();
			}}
		>
			<DrawerContent
				// The place on the shelf may have moved to another group meanwhile, or be gone.
				finalFocus={() =>
					document.getElementById(`inventory-${item?.id}`) ?? document.querySelector('h1')
				}
			>
				{item && <SheetBody key={item.id} item={item} onClose={onClose} {...rest} />}
			</DrawerContent>
		</Drawer>
	);
}

function SheetBody({
	item,
	gone,
	items,
	shareCode,
	memberId,
	marks,
	onClose,
	onChanged,
}: Omit<InventoryItemSheetProps, 'open' | 'item'> & { item: InventoryItemDto }) {
	const t = useTranslations('inventory');
	const locale = useLocale() as Locale;
	const quantityText = useQuantityText();
	const [editing, setEditing] = useState(false);
	// On short screens the buttons below stay in view.
	const [box] = useState(() => (window.innerHeight < 700 ? 104 : 156));
	const { quantity, action, tap } = useInventoryQuantity({
		item,
		shareCode,
		memberId,
		onChanged,
		onGone: () => onChanged(undefined, item.id),
	});
	const listName = normalizeForMatch(item.name);
	const listedBy = marks.listed?.get(listName);
	// Reaching the minimum puts it on the list as well: the server does that with the same request.
	const reachesMinimum =
		action !== null && quantity <= item.threshold && item.quantity > item.threshold;
	const adding = marks.adding.has(listName) || reachesMinimum;

	const heroRef = useRef<HTMLSpanElement>(null);
	useLayoutEffect(() => {
		const hero = heroRef.current?.querySelector('img');
		return flyPhoto(photoOf(item.id), hero, hero?.parentElement);
	}, [item.id]);
	const amountRef = useRoll<HTMLSpanElement>(quantity);

	// The button leaves once the thing is on the list: focus goes to the row that says so.
	const listRow = useRef<HTMLAnchorElement>(null);
	const asked = useRef(false);
	useLayoutEffect(() => {
		if (listedBy === undefined || !asked.current) return;
		asked.current = false;
		listRow.current?.focus({ preventScroll: true });
		hop(heroRef.current);
	}, [listedBy]);

	// An open form explains the removal itself; the sheet follows once it is closed.
	useEffect(() => {
		if (gone && !editing) onClose();
	}, [gone, editing, onClose]);

	return (
		<>
			<SheetBar
				title={<span className="line-clamp-4 break-words hyphens-auto">{item.name}</span>}
			/>
			<div className="flex min-h-0 flex-col overflow-y-auto px-5">
				<ShelfStage box={box} className="shrink-0">
					<ShelfPhotos
						ref={heroRef}
						name={item.name}
						quantity={quantity}
						threshold={item.threshold}
						box={box}
						className="justify-center"
					/>
				</ShelfStage>
				<div className="@container shrink-0">
					{/* With large text the amount stands above the two buttons instead of between them. */}
					<div className="flex flex-wrap items-center justify-between gap-x-1 gap-y-2">
						<Button
							type="button"
							variant="secondary"
							size="icon-lg"
							onClick={() => tap(-1)}
							disabled={quantity === 0}
							focusableWhenDisabled
							className="shrink-0 aria-disabled:pointer-events-none aria-disabled:opacity-40"
							aria-label={
								quantity === 0
									? t('stepper.decreaseZeroAria', { name: item.name })
									: t('stepper.decreaseAria', { name: item.name })
							}
						>
							<Minus aria-hidden />
						</Button>
						<p
							aria-live="polite"
							aria-atomic="true"
							className="flex min-w-0 flex-col items-center text-center @max-[14rem]:order-first @max-[14rem]:basis-full"
						>
							<span ref={amountRef} className="text-5xl font-bold">
								{formatDecimal(quantity, locale)}
							</span>{' '}
							<span className="text-body text-muted-foreground">
								{t('unit', { unit: item.unit, count: quantity })}
							</span>
						</p>
						<Button
							type="button"
							variant="secondary"
							size="icon-lg"
							className="shrink-0"
							onClick={() => tap(1)}
							aria-label={t('stepper.increaseAria', { name: item.name })}
						>
							<Plus aria-hidden />
						</Button>
					</div>
				</div>
				<div className="mt-5 shrink-0">
					<DetailRow icon={ShoppingBag} label={t('form.threshold')}>
						{quantityText(item.threshold, item.unit)}
					</DetailRow>
					<DetailRow icon={Tag} label={t('form.category')}>
						{t(`categories.${coerceCategory(item.category)}`)}
					</DetailRow>
					{item.decrementCount30d > 0 && (
						<DetailRow icon={RotateCcw} label={t('sheet.usage')}>
							{t('sheet.usageValue', { count: item.decrementCount30d })}
						</DetailRow>
					)}
					{listedBy !== undefined && (
						<Link
							ref={listRow}
							href={marks.href}
							className="block rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring motion-safe:transition-transform motion-safe:duration-150 motion-safe:active:scale-[0.98]"
						>
							<DetailRow icon={ListChecks} label={t('sheet.list')}>
								<ListedBy memberId={listedBy} label={t('sheet.listed')} />
								<ChevronRight aria-hidden className="-mr-1 size-5 text-muted-foreground" />
							</DetailRow>
						</Link>
					)}
				</div>
				<EditOrRemove
					item={item}
					shareCode={shareCode}
					memberId={memberId}
					onEdit={() => setEditing(true)}
					onRemoved={() => onChanged(undefined, item.id)}
				/>
			</div>
			{marks.listed && listedBy === undefined ? (
				<DrawerFooter className="pt-2.5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
					<Button
						type="button"
						size="lg"
						className="px-4 aria-disabled:pointer-events-none"
						disabled={adding}
						focusableWhenDisabled
						aria-busy={adding}
						onClick={() => {
							asked.current = true;
							marks.addToList(item);
						}}
					>
						{adding && <Spinner aria-hidden />}
						{t('shelf.add')}
					</Button>
				</DrawerFooter>
			) : (
				<div className="h-[max(1.25rem,env(safe-area-inset-bottom))] shrink-0" />
			)}
			<InventoryFormDrawer
				// Steps still on their way are part of what the form starts from.
				open={editing && action === null}
				shareCode={shareCode}
				memberId={memberId}
				initial={item}
				items={items}
				onClose={() => setEditing(false)}
				onSaved={onChanged}
			/>
		</>
	);
}

/** Two quiet buttons; removing asks once more in the same place. */
function EditOrRemove({
	item,
	shareCode,
	memberId,
	onEdit,
	onRemoved,
}: {
	item: InventoryItemDto;
	shareCode: string;
	memberId: string;
	onEdit: () => void;
	onRemoved: () => void;
}) {
	const t = useTranslations('inventory.sheet');
	const toast = useToast();
	const confirm = useConfirmDelete();
	const [removing, setRemoving] = useState(false);
	const armed = confirm.confirmId === item.id || removing;
	const removeRef = useRef<HTMLButtonElement>(null);
	const cancelRef = useRef<HTMLButtonElement>(null);
	const wasArmed = useRef(false);

	// Both states swap their buttons: focus goes to the safe choice, and back to "Remove".
	useEffect(() => {
		if (armed === wasArmed.current) return;
		wasArmed.current = armed;
		(armed ? cancelRef : removeRef).current?.focus();
	}, [armed]);

	async function remove(): Promise<void> {
		if (removing || !confirm.request(item.id)) return;
		setRemoving(true);
		const res = await apiFetch(
			`/api/wg/${encodeURIComponent(shareCode)}/inventory/${encodeURIComponent(item.id)}`,
			{ method: 'DELETE', memberId },
		);
		setRemoving(false);
		// Already removed by a housemate: the same result.
		if (res.ok || (res.status === 404 && res.error === 'item_not_found')) onRemoved();
		else toast.error(t('removeFailed', { name: item.name }));
	}

	return (
		<div className="mt-4 grid shrink-0 grid-cols-[repeat(auto-fit,minmax(min(7rem,100%),1fr))] gap-2.5">
			{armed ? (
				<>
					<Button
						type="button"
						variant="secondary"
						size="lg"
						ref={cancelRef}
						onClick={confirm.cancel}
						disabled={removing}
						focusableWhenDisabled
						aria-label={t('cancelRemoveAria', { name: item.name })}
					>
						{t('cancel')}
					</Button>
					<Button
						type="button"
						variant="destructive"
						size="lg"
						onClick={() => void remove()}
						disabled={removing}
						focusableWhenDisabled
						aria-busy={removing}
						aria-label={t('removeFinalAria', { name: item.name })}
					>
						{removing && <Spinner aria-hidden />}
						{t('removeFinal')}
					</Button>
				</>
			) : (
				<>
					<Button
						type="button"
						variant="secondary"
						size="lg"
						onClick={onEdit}
						aria-label={t('editAria', { name: item.name })}
					>
						{t('edit')}
					</Button>
					<Button
						type="button"
						variant="secondary"
						size="lg"
						ref={removeRef}
						onClick={() => void remove()}
						aria-label={t('removeAria', { name: item.name })}
					>
						{t('remove')}
					</Button>
				</>
			)}
		</div>
	);
}
