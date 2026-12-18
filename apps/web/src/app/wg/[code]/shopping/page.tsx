'use client';
import { ListChecks } from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useRef, useState } from 'react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
	Empty,
	EmptyContent,
	EmptyDescription,
	EmptyHeader,
	EmptyMedia,
	EmptyTitle,
} from '@/components/ui/empty';
import { LoadErrorBanner } from '@/components/wg/LoadErrorBanner';
import { SoloInviteRow } from '@/components/wg/SoloInviteRow';
import { SubNav } from '@/components/wg/SubNav';
import { useWg } from '@/components/wg/WgContextProvider';
import { useCachedFetch } from '@/core/hooks/use-cached-fetch';
import { MS_PER_DAY } from '@/core/utils/time';
import { InventoryRestockPrompt } from '@/features/inventory/components/InventoryRestockPrompt';
import type { InventoryItemDto } from '@/features/inventory/inventory';
import { ClearBoughtDialog } from '@/features/shopping/components/ClearBoughtDialog';
import { QUICK_SHOPPING_ITEMS } from '@/features/shopping/components/constants';
import { ListSkeleton, SuggestionsSkeleton } from '@/features/shopping/components/ListSkeleton';
import { ShoppingAddBar } from '@/features/shopping/components/ShoppingAddBar';
import { ShoppingList } from '@/features/shopping/components/ShoppingList';
import { ShoppingReceiptPrompt } from '@/features/shopping/components/ShoppingReceiptPrompt';
import { ShoppingSuggestions } from '@/features/shopping/components/ShoppingSuggestions';
import { useShoppingPage } from '@/features/shopping/hooks/use-shopping-page';
import { hasSavedItem, splitShoppingItems } from '@/features/shopping/shopping-view';
import { buildSuggestionGroups } from './shopping-suggestions';

const NO_INVENTORY: InventoryItemDto[] = [];
/** Only the buyer's own purchases of the last hours trigger the restock prompt. */
const RESTOCK_WINDOW_MS = MS_PER_DAY / 2;

export default function ShoppingPage() {
	const t = useTranslations('shopping.page');
	const tQuick = useTranslations('shopping.suggestions.quick');
	const tCommon = useTranslations('common');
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
	const { open, done, openItems, doneItems } = splitShoppingItems(items);
	const actionError =
		shopping.toggleError ?? (shopping.removeErrorId ? null : shopping.removeError);

	// Suggestions and list appear together once list and pantry are loaded: otherwise
	// the groups swap after loading and push the list down (layout shift).
	// Without a list (load error) the open items are unknown, so nothing is offered for adding.
	const listUnknown = Boolean(loadError) && items.length === 0;
	// Only the first load without an error holds the suggestions back; a slow or failing pantry
	// request must never hide the list itself.
	const inventoryPending = inventoryLoading && !inventoryError && cachedInventory === undefined;
	const suggestionsPending = initialLoading || inventoryPending || listUnknown;
	const now = Date.now();
	const suggestionGroups = suggestionsPending
		? []
		: buildSuggestionGroups({
				items,
				inventory,
				staples: QUICK_SHOPPING_ITEMS.map((key) => tQuick(key)),
				now,
			});

	return (
		<div data-household-content className="mx-auto flex w-full max-w-4xl flex-col gap-3 px-4 py-3">
			<SubNav liveCount={!initialLoading && !loadError ? open.length : undefined} />
			{/* The active tab already names the page; title and count stay for screen readers. */}
			<header className="sr-only">
				<h1 ref={headingRef} tabIndex={-1}>
					{t('title')}
				</h1>
				<p aria-live="polite" aria-atomic="true">
					{initialLoading && items.length === 0
						? tCommon('loading')
						: t('openCount', { count: open.length })}
				</p>
			</header>

			{inventoryPending && !initialLoading && !listUnknown && <SuggestionsSkeleton />}
			{suggestionGroups.length > 0 && (
				<ShoppingSuggestions
					groups={suggestionGroups}
					disabled={add.adding}
					onAdd={(name) => void add.add(name)}
				/>
			)}

			{shopping.queuedCount > 0 && (
				<Alert>
					<AlertDescription>{t('queued', { count: shopping.queuedCount })}</AlertDescription>
				</Alert>
			)}
			{loadError && (
				<LoadErrorBanner
					message={loadError}
					onRetry={() => void shopping.load(false)}
					busy={initialLoading}
					retryLabel={t('reload')}
				/>
			)}
			{initialLoading && items.length === 0 ? (
				<ListSkeleton withSuggestions />
			) : listUnknown ? null : items.length === 0 ? (
				<Empty>
					<EmptyHeader>
						<EmptyMedia variant="icon">
							<ListChecks aria-hidden />
						</EmptyMedia>
						<EmptyTitle>{t('emptyTitle')}</EmptyTitle>
						<EmptyDescription>
							{suggestionGroups.length > 0 ? t('emptyWithSuggestions') : t('empty')}
						</EmptyDescription>
					</EmptyHeader>
					<EmptyContent>
						<SoloInviteRow centered />
					</EmptyContent>
				</Empty>
			) : (
				<ShoppingList
					openItems={openItems}
					doneItems={doneItems}
					members={members}
					memberId={identity.memberId}
					shareCode={wg.shareCode}
					highlightedId={shopping.flashId ?? highlightedId}
					doneOpen={shopping.doneOpen}
					onDoneOpenChange={shopping.setDoneOpen}
					isPending={shopping.isPending}
					onToggle={shopping.toggleBought}
					onRemove={(id, name) => shopping.remove(id, name).then(keepFocus)}
					onEdit={shopping.edit}
					removeError={shopping.removeError}
					removeErrorId={shopping.removeErrorId}
					isAdmin={isAdmin}
					clearingBought={shopping.clearingBought}
					onClearRequest={() => setClearConfirmOpen(true)}
					queuedCount={shopping.queuedCount}
				/>
			)}
			{/* Once an item is saved, flatmates have a reason to join: offer it below the list. */}
			{!initialLoading && hasSavedItem(items) && (
				<SoloInviteRow
					text={tSolo('shopping')}
					dismissKey="shopping"
					onDismiss={() => keepFocus(true)}
				/>
			)}
			<ShoppingReceiptPrompt
				doneItems={doneItems}
				memberId={identity.memberId}
				shareCode={wg.shareCode}
			/>
			<InventoryRestockPrompt
				items={inventory}
				purchases={done
					.filter(
						(item) =>
							item.boughtByMemberId === identity.memberId &&
							item.boughtAt !== null &&
							now - Date.parse(item.boughtAt) < RESTOCK_WINDOW_MS,
					)
					.flatMap((item) =>
						item.boughtAt ? [{ id: item.id, name: item.name, boughtAt: item.boughtAt }] : [],
					)}
				shareCode={wg.shareCode}
				memberId={identity.memberId}
				onRestocked={refreshInventory}
			/>
			<ShoppingAddBar
				value={add.newName}
				onChange={add.changeName}
				onSubmit={add.submit}
				adding={add.adding}
				addError={add.addError}
				addNotice={shopping.addNotice}
				actionError={actionError}
				toggleNotice={shopping.toggleNotice}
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
