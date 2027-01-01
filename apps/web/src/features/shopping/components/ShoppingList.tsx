import { useTranslations } from 'next-intl';
import { type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/Toast';
import { readOfflineQueue } from '@/core/offline/offline-client';
import { isQueuedCreateId } from '@/core/offline/offline-queue';
import { BoughtRow } from '@/features/shopping/components/BoughtRow';
import { BoughtSection } from '@/features/shopping/components/BoughtSection';
import { ITEM_GRID } from '@/features/shopping/components/item-grid';
import {
	ShoppingItemTile,
	type ShoppingRowProps,
} from '@/features/shopping/components/ShoppingItemTile';
import type { ShoppingItem } from '@/features/shopping/components/shopping-types';
import type { EditShoppingItem } from '@/features/shopping/hooks/use-shopping-edit';
import { isTempItemId } from '@/features/shopping/shopping-view';
import type { Message } from '@/shared/i18n/message';
import type { MemberInfo } from '@/shared/lib/member-types';

/** Rows per list rendered initially; "Show more" loads more. */
const ROW_RENDER_PAGE = 100;

const UNKNOWN_MEMBER: MemberInfo = { name: '?', color: null };

interface ShoppingListProps {
	openItems: ShoppingItem[];
	doneItems: ShoppingItem[];
	members: { id: string; name: string; color?: string | null }[];
	memberId: string;
	shareCode: string;
	highlightedId: string | null;
	doneOpen: boolean;
	onDoneOpenChange: (open: boolean) => void;
	isPending: (id: string) => boolean;
	onToggle: (item: ShoppingItem) => void;
	/** Ids of ticked rows that fold away now. */
	leaving: readonly string[];
	/** A ticked row has folded away. */
	onSettled: (id: string) => void;
	onRemove: (id: string, itemName: string) => Promise<unknown>;
	onEdit: EditShoppingItem;
	removeError: Message | null;
	removeErrorId: string | null;
	isAdmin: boolean;
	clearingBought: boolean;
	onClearRequest: () => void;
	/** Length of the offline queue; changes whenever queued updates do. */
	queuedCount: number;
	/** The bought items show their photos while closed, unless the row above already does. */
	photosShown: boolean;
	/** Shown between the open and the bought items. */
	children: ReactNode;
}

export function ShoppingList({
	openItems,
	doneItems,
	members,
	memberId,
	shareCode,
	highlightedId,
	doneOpen,
	onDoneOpenChange,
	isPending,
	onToggle,
	leaving,
	onSettled,
	onRemove,
	onEdit,
	removeError,
	removeErrorId,
	isAdmin,
	clearingBought,
	onClearRequest,
	queuedCount,
	photosShown,
	children,
}: ShoppingListProps) {
	const t = useTranslations('shopping.list');
	const tToggle = useTranslations('shopping.toggle');
	const toast = useToast();
	// A sheet lives in its row and goes with it. If somebody else took the item off, say why.
	const openSheetRef = useRef<string | null>(null);
	const onSheet = useCallback((id: string, open: boolean) => {
		if (open) openSheetRef.current = id;
		else if (openSheetRef.current === id) openSheetRef.current = null;
	}, []);
	const remove = useCallback(
		(id: string, itemName: string) => {
			openSheetRef.current = null;
			return onRemove(id, itemName);
		},
		[onRemove],
	);
	useEffect(() => {
		const id = openSheetRef.current;
		if (!id || [...openItems, ...doneItems].some((item) => item.id === id)) return;
		openSheetRef.current = null;
		// An item just added changes its id once the server has it.
		if (!isTempItemId(id) && !isQueuedCreateId(id)) toast.info(tToggle('itemGone'));
	}, [openItems, doneItems, toast, tToggle]);
	const [rowLimit, setRowLimit] = useState(ROW_RENDER_PAGE);

	const memberInfoById = useMemo(() => {
		const map = new Map<string, MemberInfo>();
		for (const member of members) {
			map.set(member.id, { name: member.name, color: member.color ?? null });
		}
		return map;
	}, [members]);

	const memberLookup = useCallback(
		(id: string | null): MemberInfo => {
			if (!id) return UNKNOWN_MEMBER;
			return memberInfoById.get(id) ?? UNKNOWN_MEMBER;
		},
		[memberInfoById],
	);

	// The queue is read from localStorage, so it is recomputed only when the list or the queue
	// length changes.
	// biome-ignore lint/correctness/useExhaustiveDependencies: queuedCount and the item lists signal queue changes
	const queuedShoppingUpdateIds = useMemo(
		() =>
			new Set(
				readOfflineQueue()
					.filter(
						(action) =>
							action.type === 'shopping.update' &&
							action.shareCode === shareCode &&
							action.memberId === memberId,
					)
					.map((action) => String(action.payload.itemId)),
			),
		[shareCode, memberId, queuedCount, openItems, doneItems],
	);

	// Render long lists truncated at first; the highlighted element always stays in the DOM.
	const visibleCount = (list: ShoppingItem[], limit: number): number =>
		Math.min(list.length, Math.max(limit, list.findIndex((item) => item.id === highlightedId) + 1));
	const visibleOpenCount = visibleCount(openItems, rowLimit);
	const visibleDoneCount = visibleCount(doneItems, rowLimit);
	const showMore = () => setRowLimit((limit) => limit + ROW_RENDER_PAGE);

	const rowProps = (item: ShoppingItem): ShoppingRowProps => ({
		item,
		adder: memberLookup(item.addedByMemberId),
		buyer: item.boughtByMemberId ? memberLookup(item.boughtByMemberId) : null,
		pending: isPending(item.id),
		queued: queuedShoppingUpdateIds.has(item.id),
		unsent: queuedShoppingUpdateIds.has(item.id) || isQueuedCreateId(item.id),
		onToggle,
		onRemove: remove,
		onEdit,
		onSheet,
		removeError: removeErrorId === item.id ? removeError : null,
		// The server route also lets the admin remove other people's items.
		canRemove: item.addedByMemberId === memberId || isAdmin,
		highlighted: highlightedId === item.id,
		shareCode,
	});

	return (
		<section aria-label={t('sectionLabel')} className="flex flex-col gap-6">
			{openItems.length > 0 && (
				<div className="flex flex-col gap-2">
					<ul className={ITEM_GRID}>
						{openItems.slice(0, visibleOpenCount).map((item) => (
							<ShoppingItemTile
								key={item.id}
								{...rowProps(item)}
								leaving={leaving.includes(item.id)}
								onSettled={onSettled}
							/>
						))}
					</ul>
					{visibleOpenCount < openItems.length && (
						<Button variant="secondary" onClick={showMore}>
							{t('showMore', { count: openItems.length - visibleOpenCount })}
						</Button>
					)}
				</div>
			)}
			{children}
			{doneItems.length > 0 && (
				<BoughtSection
					items={doneItems}
					open={doneOpen}
					onOpenChange={onDoneOpenChange}
					onClear={isAdmin ? onClearRequest : undefined}
					clearing={clearingBought}
					photosShown={photosShown}
				>
					<ul className="flex flex-col">
						{doneItems.slice(0, visibleDoneCount).map((item) => (
							<BoughtRow key={item.id} {...rowProps(item)} />
						))}
					</ul>
					{visibleDoneCount < doneItems.length && (
						<Button variant="secondary" className="mt-2 w-full" onClick={showMore}>
							{t('showMore', { count: doneItems.length - visibleDoneCount })}
						</Button>
					)}
				</BoughtSection>
			)}
		</section>
	);
}
