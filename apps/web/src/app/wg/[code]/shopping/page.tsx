'use client';

import dynamic from 'next/dynamic';
import { useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useMemo, useRef, useState } from 'react';
import { Empty } from '@/components/ui/empty';
import { LoadErrorBanner } from '@/components/wg/LoadErrorBanner';
import { PlaceStrip } from '@/components/wg/PlaceStrip';
import { SoloInviteRow } from '@/components/wg/SoloInviteRow';
import { StageSheet } from '@/components/wg/Stage';
import { useWg } from '@/components/wg/WgContextProvider';
import { useCachedFetch } from '@/core/hooks/use-cached-fetch';
import { MS_PER_DAY } from '@/core/utils/time';
import { InventoryRestockPrompt } from '@/features/inventory/components/InventoryRestockPrompt';
import type { InventoryItemDto } from '@/features/inventory/inventory';
import { EarlierPurchases } from '@/features/shopping/components/CartTray';
import { ClearBoughtDialog } from '@/features/shopping/components/ClearBoughtDialog';
import { QUICK_SHOPPING_ITEMS } from '@/features/shopping/components/constants';
import { GoingShopping } from '@/features/shopping/components/GoingShopping';
import { GroceryPhoto } from '@/features/shopping/components/GroceryPhoto';
import { ListSkeleton } from '@/features/shopping/components/ListSkeleton';
import { ShoppingDock } from '@/features/shopping/components/ShoppingDock';
import { ShoppingList } from '@/features/shopping/components/ShoppingList';
import { ShoppingStatus } from '@/features/shopping/components/ShoppingStatus';
import {
	type Shelf,
	ShelfSkeleton,
	SuggestionShelf,
} from '@/features/shopping/components/SuggestionShelf';
import { useAisleOrder } from '@/features/shopping/components/use-aisle-order';
import { useFreshPurchases } from '@/features/shopping/components/use-fresh-purchases';
import { useTickedRows } from '@/features/shopping/components/use-ticked-rows';
import { useShoppingPage } from '@/features/shopping/hooks/use-shopping-page';
import { hasSavedItem, splitShoppingItems } from '@/features/shopping/shopping-view';
import { whenOnline } from '@/shared/lib/when-online';
import { buildShelf } from './shopping-suggestions';

/** Reads the expenses, so it stays out of the first load. */
const NextPayer = dynamic(
	whenOnline(() => import('./NextPayer').then((module) => module.NextPayer)),
	{
		ssr: false,
	},
);

const NO_INVENTORY: InventoryItemDto[] = [];
const NO_NAMES: string[] = [];
const NONE_LOW: ReadonlySet<string> = new Set();
/** Only the buyer's own purchases of the last hours trigger the restock prompt. */
const RESTOCK_WINDOW_MS = MS_PER_DAY / 2;
const SAME_SHOPPING_MS = 30 * 60_000;

export default function ShoppingPage() {
	const t = useTranslations('shopping.page');
	const tSuggestions = useTranslations('shopping.suggestions');
	const tSolo = useTranslations('home.soloInvite');
	const { wg, members, identity, isAdmin } = useWg();
	const searchParams = useSearchParams();
	const highlightedId = searchParams.get('highlight');
	const prefillName = searchParams.get('name');
	const {
		data: cachedInventory,
		isLoading: inventoryLoading,
		error: inventoryError,
		refresh: refreshInventory,
	} = useCachedFetch<{
		items: InventoryItemDto[];
	}>(`/api/wg/${encodeURIComponent(wg.shareCode)}/inventory`, {
		memberId: identity.memberId,
	});
	const shopping = useShoppingPage({ wg, identity, prefillName, highlightedId, refreshInventory });
	const { items, initialLoading, loadError, add } = shopping;
	const [clearConfirmOpen, setClearConfirmOpen] = useState(false);
	const headingRef = useRef<HTMLHeadingElement>(null);
	// Row or done block disappears together with its focus: keep it on the page instead of letting it fall to BODY.
	const keepFocus = (ok: boolean): void => {
		if (ok) requestAnimationFrame(() => headingRef.current?.focus({ preventScroll: true }));
	};

	// Derived directly instead of mirrored via an effect: otherwise one frame
	// renders with an empty pantry and the suggestions jump.
	const inventory = cachedInventory?.items ?? NO_INVENTORY;
	const { open, done, openItems, doneItems } = useMemo(() => splitShoppingItems(items), [items]);
	const rows = useTickedRows(openItems, doneItems, shopping.toggleBought);
	const openRows = useAisleOrder(rows.openRows, shopping.settled);
	const purchases = useFreshPurchases({
		doneItems,
		memberId: identity.memberId,
		shareCode: wg.shareCode,
	});
	const cart = {
		...purchases,
		// The buttons disappear together with the cart.
		dismiss: () => {
			purchases.dismiss();
			keepFocus(true);
		},
	};
	/** Opens the ticked items at the newest one of this visit. */
	const showCart = (): void => {
		const newest = cart.items[0]?.id;
		shopping.setDoneOpen(true);
		requestAnimationFrame(() => {
			const row = document.getElementById(`shopping-${newest}`);
			row?.scrollIntoView({ block: 'center' });
			row?.querySelector('button')?.focus({ preventScroll: true });
		});
	};
	/** The cart stands at the input while shopping; later the same offer is a quiet row. */
	const shoppingNow = cart.items.some(
		(item) =>
			rows.thisVisit.has(item.id) ||
			// A reload at the till is still the same shopping.
			Date.parse(item.boughtAt ?? '') > Date.now() - SAME_SHOPPING_MS,
	);
	const actionError =
		shopping.toggleError ?? (shopping.removeErrorId ? null : shopping.removeError);

	// Without a list (load error) the open items are unknown, so nothing is offered for adding.
	const listUnknown = Boolean(loadError) && items.length === 0;
	// Only the first load without an error holds the suggestions back; a slow or failing pantry
	// request must never hide the list itself.
	const inventoryPending = inventoryLoading && !inventoryError && cachedInventory === undefined;
	const suggestionsPending = initialLoading || inventoryPending || listUnknown;
	const now = Date.now();
	const shelf = suggestionsPending
		? null
		: buildShelf({
				items,
				inventory,
				staples: QUICK_SHOPPING_ITEMS.map((key) => tSuggestions(`quick.${key}`)),
				now,
			});
	const loading = initialLoading && items.length === 0;
	const empty = !loading && !listUnknown && items.length === 0;

	const listDone = !loading && !listUnknown && rows.openRows.length === 0;
	// Without open items the page is about what to put on the list, and stays so for this visit.
	const [offering, setOffering] = useState(listDone);
	if (listDone && !offering) setOffering(true);
	// Next to an open list only what runs low is worth a place; the input offers the rest.
	const urgent: Shelf | null = shelf && {
		label: { key: 'shopping.suggestions.lowStock' },
		names: shelf.names.filter(
			(name) => shelf.low.has(name) || shelf.label.key === 'shopping.suggestions.lowStock',
		),
		low: NONE_LOW,
	};
	const offered = offering ? shelf : urgent;
	const shelfBlock = !loading && !listUnknown && (
		<>
			{offered ? (
				<SuggestionShelf {...offered} onAdd={add.add} onLeft={() => keepFocus(true)} />
			) : (
				offering && <ShelfSkeleton />
			)}
			<output className="sr-only">
				{add.addedSuggestion && tSuggestions('added', { name: add.addedSuggestion })}
			</output>
		</>
	);

	/** The door to the supplies; the shelf above names what runs low. */
	const supplies = !inventoryPending && (
		<PlaceStrip
			href={`/wg/${encodeURIComponent(wg.shareCode)}/supplies`}
			title={t('supplies.title')}
			detail={
				inventory.length === 0
					? t('supplies.empty')
					: t('supplies.full', { count: inventory.length })
			}
		>
			{inventory.slice(0, 3).map(({ id, name }) => (
				<GroceryPhoto key={id} name={name} box={68} />
			))}
		</PlaceStrip>
	);
	/** One question at a time: the next purchase follows once this one is answered. */
	const restock = (
		<div className="empty:hidden [&>[role=status]>div+div]:hidden">
			<InventoryRestockPrompt
				items={inventory}
				purchases={done.flatMap(({ id, name, boughtAt, boughtByMemberId }) =>
					boughtAt !== null &&
					boughtByMemberId === identity.memberId &&
					now - Date.parse(boughtAt) < RESTOCK_WINDOW_MS
						? [{ id, name, boughtAt }]
						: [],
				)}
				shareCode={wg.shareCode}
				memberId={identity.memberId}
				onRestocked={refreshInventory}
			/>
		</div>
	);

	return (
		<div data-household-content className="mx-auto flex w-full max-w-4xl flex-col">
			{/* The header already names the page; the title stays for screen readers. */}
			<h1 ref={headingRef} tabIndex={-1} className="sr-only">
				{t('title')}
			</h1>
			<StageSheet>
				{loadError && (
					<LoadErrorBanner
						message={loadError}
						onRetry={() => void shopping.load(false)}
						busy={initialLoading}
						retryLabel={t('reload')}
					/>
				)}
				{members.filter((member) => member.active).length >= 2 &&
					(hasSavedItem(open) || cart.items.length > 0) && (
						<div className="flex flex-col gap-2 empty:hidden">
							{hasSavedItem(open) && (
								<GoingShopping
									shareCode={wg.shareCode}
									memberId={identity.memberId}
									onListChanged={() => void shopping.load(true)}
								/>
							)}
							<NextPayer />
						</div>
					)}
				{loading && <ListSkeleton />}
				{listDone && (
					<ShoppingStatus
						openCount={open.length}
						boughtByMe={cart.items.length}
						hasItems={items.length > 0}
					/>
				)}
				{empty && shelfBlock}
				{items.length === 0 && restock}
				{items.length === 0 && supplies}
				{empty && (
					<Empty className="p-0 pt-6 pb-6">
						<SoloInviteRow centered />
					</Empty>
				)}
				{items.length > 0 && (
					<ShoppingList
						openItems={openRows}
						doneItems={rows.doneRows}
						members={members}
						memberId={identity.memberId}
						shareCode={wg.shareCode}
						highlightedId={shopping.flashId ?? highlightedId}
						doneOpen={shopping.doneOpen}
						onDoneOpenChange={shopping.setDoneOpen}
						isPending={shopping.isPending}
						onToggle={rows.toggle}
						leaving={rows.leaving}
						onSettled={rows.settle}
						onRemove={(id, name) => shopping.remove(id, name).then(keepFocus)}
						onEdit={shopping.edit}
						removeError={shopping.removeError}
						removeErrorId={shopping.removeErrorId}
						isAdmin={isAdmin}
						clearingBought={shopping.clearingBought}
						onClearRequest={() => setClearConfirmOpen(true)}
						queuedCount={shopping.queuedCount}
						photosShown={shoppingNow || cart.items.length === 0}
					>
						{restock}
						{shelfBlock}
						{supplies}
						{!shoppingNow && cart.items.length > 0 && <EarlierPurchases purchases={cart} />}
						{/* Once an item is saved, flatmates have a reason to join. */}
						{hasSavedItem(items) && (
							<SoloInviteRow
								text={tSolo('shopping')}
								dismissKey="shopping"
								onDismiss={() => keepFocus(true)}
							/>
						)}
					</ShoppingList>
				)}
			</StageSheet>
			<ShoppingDock
				cart={shoppingNow ? cart : null}
				onShowCart={showCart}
				items={items}
				suggestions={shelf?.names ?? NO_NAMES}
				onSuggestion={add.add}
				listSettled={shopping.settled}
				value={add.newName}
				onChange={add.changeName}
				onPrefill={add.prefill}
				onSubmit={add.submit}
				adding={add.adding}
				addError={add.addError}
				actionError={actionError}
				notice={shopping.addNotice}
			/>
			{isAdmin && (
				<ClearBoughtDialog
					open={clearConfirmOpen}
					onOpenChange={setClearConfirmOpen}
					doneCount={done.length}
					clearing={shopping.clearingBought}
					onConfirm={() => void shopping.clearBought().then(keepFocus)}
				/>
			)}
		</div>
	);
}
