import { useRef } from 'react';
import { holdAisleOrder } from '@/features/shopping/aisle-order';
import type { ShoppingItem } from './shopping-types';

/**
 * The open rows in aisle order, settled once per visit: when the list has been read from the server
 * (`settled`), the order on screen is kept.
 */
export function useAisleOrder(rows: ShoppingItem[], settled: boolean): ShoppingItem[] {
	const held = useRef<string[] | null>(null);
	const ordered = holdAisleOrder(rows, held.current);
	if (settled && rows.length > 0) {
		// Later arrivals get the next free place, so they keep it too.
		held.current = [...new Set([...(held.current ?? []), ...ordered.map((row) => row.id)])];
	}
	return ordered;
}
