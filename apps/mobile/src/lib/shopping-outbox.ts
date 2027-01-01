import AsyncStorage from '@react-native-async-storage/async-storage';
import { useMemo, useSyncExternalStore } from 'react';
import type { Waiting } from '~/lib/shopping-waiting';

/** Changes to shopping lists on their way, kept on the phone so that closing the app loses none. */
const WAITING_KEY = 'manawg:shopping-waiting';

type Outbox = {
	waiting: readonly Waiting[];
	/** The change that is being sent right now; it cannot be changed until the answer. */
	sending: string | null;
	/** Server id to the id the row started with, so a saved item keeps its row. */
	firstIds: ReadonlyMap<string, string>;
};

let outbox: Outbox = { waiting: [], sending: null, firstIds: new Map() };
const listeners = new Set<() => void>();

export const readOutbox = () => outbox;

export function setOutbox(next: Partial<Outbox>): void {
	outbox = { ...outbox, ...next };
	for (const listener of listeners) listener();
}

export function setWaiting(change: (waiting: readonly Waiting[]) => readonly Waiting[]): void {
	const waiting = change(outbox.waiting);
	setOutbox({ waiting });
	void AsyncStorage.setItem(WAITING_KEY, JSON.stringify(waiting)).catch(() => {});
}

/** Read once at the start, before any page is there to change it. */
export async function loadWaiting(): Promise<void> {
	try {
		const stored = await AsyncStorage.getItem(WAITING_KEY);
		const waiting: Waiting[] = JSON.parse(stored ?? '[]');
		setOutbox({ waiting: waiting.map((entry) => ({ ...entry, tried: true })) });
	} catch {}
}

function subscribe(listener: () => void) {
	listeners.add(listener);
	return () => {
		listeners.delete(listener);
	};
}

/** Everything that waits, for whichever member. */
export const useWaiting = () => useSyncExternalStore(subscribe, () => outbox.waiting);

/** What waits for this member; somebody else may have signed in on the phone before. */
export function useShoppingOutbox(memberId: string): Outbox {
	const all = useSyncExternalStore(subscribe, readOutbox);
	// The same list as long as nothing in it changes: a new one starts sending.
	const waiting = useMemo(
		() => all.waiting.filter((entry) => entry.memberId === memberId),
		[all.waiting, memberId],
	);
	return { ...all, waiting };
}
