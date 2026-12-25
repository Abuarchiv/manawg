import { useEffect, useRef, useState } from 'react';
import type { Chore } from '@/features/chores/components/chore-types';

/** How long a finished chore keeps its place in the plan, with the undo next to it. */
const STAY_MS = 8000;
/** The row folds away before the plan closes the gap. */
const FOLD_MS = 300;

export interface FinishedChore {
	/** The round that was done. The plan keeps showing it where it was. */
	before: Chore;
	undo?: (() => void) | undefined;
	leaving?: boolean;
}

export const undoButtonId = (choreId: string) => `undo-${choreId}`;

/**
 * Chores done on this page a moment ago. Nothing moves up under the finger while they wait: the
 * next chore takes the place only once the finished one has gone.
 */
export function useFinishedChores() {
	const [finished, setFinished] = useState<ReadonlyMap<string, FinishedChore>>(new Map());
	/** The chore that left last: its row in the next section unfolds instead of popping up. */
	const [settledId, setSettledId] = useState<string | null>(null);
	const timers = useRef(new Map<string, number>());
	useEffect(() => {
		const running = timers.current;
		return () => {
			for (const timer of running.values()) window.clearTimeout(timer);
		};
	}, []);

	const later = (id: string, delay: number, run: () => void) => {
		window.clearTimeout(timers.current.get(id));
		timers.current.set(id, window.setTimeout(run, delay));
	};

	/** Undefined takes the entry off the list. */
	const change = (id: string, next: (entry: FinishedChore) => FinishedChore | undefined) =>
		setFinished((current) => {
			const entry = current.get(id);
			if (!entry) return current;
			const rest = new Map(current);
			const changed = next(entry);
			if (changed) rest.set(id, changed);
			else rest.delete(id);
			return rest;
		});

	function settle(id: string): void {
		// Someone on the keyboard is still deciding.
		if (document.getElementById(undoButtonId(id))?.matches(':focus-visible')) {
			later(id, STAY_MS, () => settle(id));
			return;
		}
		change(id, (entry) => ({ ...entry, leaving: true }));
		later(id, FOLD_MS, () => {
			setSettledId(id);
			change(id, () => undefined);
		});
	}

	return {
		finished,
		settledId,
		finish(entry: FinishedChore): void {
			const { id } = entry.before;
			setFinished((current) => new Map(current).set(id, entry));
			later(id, STAY_MS, () => settle(id));
		},
		/** The undo is on its way and cannot be asked for twice. */
		undoStarted: (id: string) => change(id, (entry) => ({ ...entry, undo: undefined })),
		reopen(id: string): void {
			window.clearTimeout(timers.current.get(id));
			change(id, () => undefined);
		},
	};
}
