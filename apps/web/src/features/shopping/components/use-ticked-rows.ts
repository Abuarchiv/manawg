import { useCallback, useEffect, useRef, useState } from 'react';
import type { ShoppingItem } from './shopping-types';

/** Ticked rows fold away together after this pause, so none moves under the finger in between. */
const PAUSE_MS = 900;

const without = (id: string) => (ids: readonly string[]) =>
	ids.includes(id) ? ids.filter((current) => current !== id) : ids;

/**
 * Keeps an item that was just ticked off in its place on the open list until its row has folded
 * away and reports `settle`. Only the own tap does this; changes from others arrive as they are.
 */
export function useTickedRows(
	openItems: ShoppingItem[],
	doneItems: ShoppingItem[],
	onToggle: (item: ShoppingItem) => Promise<void>,
) {
	const [ticked, setTicked] = useState<readonly string[]>([]);
	/** Everything ticked off since the page was opened. */
	const [thisVisit, setThisVisit] = useState<ReadonlySet<string>>(new Set());
	/** Those among them that fold away right now. */
	const [leaving, setLeaving] = useState<readonly string[]>([]);
	useEffect(() => {
		if (ticked.length === 0) return;
		const timer = window.setTimeout(() => setLeaving(ticked), PAUSE_MS);
		return () => window.clearTimeout(timer);
	}, [ticked]);
	const settle = useCallback((id: string) => {
		setTicked(without(id));
		setLeaving(without(id));
	}, []);
	const saving = useRef(new Set<string>());
	/** Unticked while the tick was still being saved: shown as open at once, sent afterwards. */
	const [undone, setUndone] = useState<readonly string[]>([]);
	const send = useCallback(
		(item: ShoppingItem) => {
			saving.current.add(item.id);
			void onToggle(item).finally(() => {
				saving.current.delete(item.id);
				// A new array runs the effect below, by then with the saved item.
				setUndone((ids) => (ids.includes(item.id) ? [...ids] : ids));
			});
		},
		[onToggle],
	);
	useEffect(() => {
		for (const id of undone) {
			if (saving.current.has(id)) continue;
			setUndone(without(id));
			const saved = doneItems.find((item) => item.id === id);
			if (saved) send(saved);
		}
	}, [undone, doneItems, send]);
	const toggle = useCallback(
		(item: ShoppingItem) => {
			settle(item.id);
			setUndone(without(item.id));
			if (item.boughtAt === null) {
				setTicked((ids) => [...ids, item.id]);
				setThisVisit((ids) => new Set(ids).add(item.id));
			} else if (saving.current.has(item.id)) {
				setUndone((ids) => [...ids, item.id]);
				return;
			}
			if (!saving.current.has(item.id)) send(item);
		},
		[send, settle],
	);
	const staying = doneItems.flatMap((item) => {
		if (undone.includes(item.id)) return { ...item, boughtAt: null };
		return ticked.includes(item.id) ? item : [];
	});
	return {
		openRows:
			staying.length === 0
				? openItems
				: [...openItems, ...staying].sort(
						(a, b) => a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id),
					),
		doneRows:
			staying.length === 0
				? doneItems
				: doneItems.filter(({ id }) => !ticked.includes(id) && !undone.includes(id)),
		leaving,
		thisVisit,
		toggle,
		settle,
	};
}
