import { MS_PER_DAY } from '@/core/utils/time';
import {
	type InventoryItemDto,
	isBelowThreshold,
	normalizeForMatch,
} from '@/features/inventory/inventory';
import type { Shelf } from '@/features/shopping/components/SuggestionShelf';
import type { ShoppingItem } from '@/features/shopping/components/shopping-types';

/** Items bought within this window are not suggested again. */
const RECENTLY_BOUGHT_MS = MS_PER_DAY;
/** The shelf shows this many at a time; the others move up, or are found by typing. */
const FULL_SHELF = 4;
const MAX_SUGGESTIONS = 12;

/**
 * Things to put on the list with one tap: nearly empty pantry items first, then the most consumed
 * ones, then what was bought before. `staples` fill the shelf when these are too few. Nothing already
 * open or just bought is offered, and each name appears once.
 */
export function buildShelf({
	items,
	inventory,
	staples,
	now,
}: {
	items: readonly ShoppingItem[];
	inventory: readonly InventoryItemDto[];
	staples: readonly string[];
	now: number;
}): Shelf {
	const taken = new Set<string>();
	for (const item of items) {
		const recent = item.boughtAt !== null && Date.parse(item.boughtAt) > now - RECENTLY_BOUGHT_MS;
		if (item.boughtAt === null || recent) taken.add(normalizeForMatch(item.name));
	}
	/** Drops what is already offered or on the list. */
	const fresh = (names: readonly string[]) =>
		names.filter((name) => {
			const key = normalizeForMatch(name);
			return !taken.has(key) && taken.add(key);
		});
	const low = fresh(inventory.filter(isBelowThreshold).map((item) => item.name));
	const frequent = fresh(
		inventory
			.filter((item) => item.decrementCount30d > 0)
			.sort((a, b) => b.decrementCount30d - a.decrementCount30d)
			.map((item) => item.name),
	);
	const earlier = fresh(
		items
			.filter((item) => item.boughtAt !== null)
			.sort((a, b) => (b.boughtAt ?? '').localeCompare(a.boughtAt ?? ''))
			.map((item) => item.name),
	);
	const known = [...low, ...frequent, ...earlier].slice(0, MAX_SUGGESTIONS);
	const names =
		known.length < FULL_SHELF ? [...known, ...fresh(staples)].slice(0, FULL_SHELF) : known;
	// The label only says what is true for all of them; otherwise the tiles that run low say so.
	const allLow = low.length >= names.length;
	const allFrequent = low.length === 0 && frequent.length >= names.length;
	const kind = allLow
		? 'lowStock'
		: allFrequent
			? 'frequent'
			: names.length === known.length
				? 'earlier'
				: 'staples';
	return {
		label: { key: `shopping.suggestions.${kind}` },
		names,
		low: new Set(allLow ? [] : low),
	};
}
