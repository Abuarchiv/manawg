import { useEffect, useState } from 'react';
import { flushSync } from 'react-dom';
import { useToast } from '@/components/ui/Toast';
import { useStableCallback } from '@/core/hooks/use-stable-callback';
import { moveSupplies } from '@/features/inventory/components/shelf-motion';
import { byUrgency, type InventoryItemDto, isBelowThreshold } from '@/features/inventory/inventory';
import { useMessage } from '@/shared/i18n/message';

/** How long a supply stays in its place after a change, so it does not jump away under the thumb. */
const REGROUP_DELAY_MS = 1500;

const placesOf = (items: readonly InventoryItemDto[]) =>
	new Map(items.map((item) => [item.id, item]));

/**
 * Splits the supplies into what runs out (the emptiest first) and the rest. A known one keeps its
 * place while its stock changes and moves only after a rest, and not behind an open sheet. Then it
 * travels there, and a message says where it went when that is off screen.
 */
export function useSettledGroups(items: readonly InventoryItemDto[], paused: boolean) {
	const toast = useToast();
	const render = useMessage();
	/** Every supply as it was when it got its place. */
	const [settled, setSettled] = useState<ReadonlyMap<string, InventoryItemDto>>(new Map());
	if (items.some((item) => !settled.has(item.id))) {
		setSettled(new Map([...placesOf(items), ...settled]));
	}
	const placed = (item: InventoryItemDto) => settled.get(item.id) ?? item;
	const moving = items.filter((item) => isBelowThreshold(placed(item)) !== isBelowThreshold(item));

	const settle = useStableCallback(() => {
		const hidden = moveSupplies(
			moving.map((item) => item.id),
			() => flushSync(() => setSettled(placesOf(items))),
		);
		for (const low of [true, false]) {
			const group = moving.filter((item) => isBelowThreshold(item) === low);
			if (!group[0] || !group.some((item) => hidden.includes(item.id))) continue;
			toast.info(
				render({
					key: low ? 'inventory.list.movedToShelf' : 'inventory.list.movedToRows',
					values: { count: group.length, name: group[0].name },
				}),
			);
		}
	});

	// A background refresh brings new objects with the same stock; it must not restart the rest.
	const change = moving.map((item) => `${item.id}:${item.quantity}`).join();
	useEffect(() => {
		if (!change || paused) return;
		let timer = window.setTimeout(settle, REGROUP_DELAY_MS);
		// Moving things under a running scroll would stop it.
		const wait = () => {
			window.clearTimeout(timer);
			timer = window.setTimeout(settle, REGROUP_DELAY_MS);
		};
		window.addEventListener('scroll', wait, { passive: true, capture: true });
		return () => {
			window.clearTimeout(timer);
			window.removeEventListener('scroll', wait, { capture: true });
		};
	}, [change, paused, settle]);

	return {
		low: items
			.filter((item) => isBelowThreshold(placed(item)))
			.sort((a, b) => byUrgency(placed(a), placed(b))),
		rest: items.filter((item) => !isBelowThreshold(placed(item))),
	};
}
