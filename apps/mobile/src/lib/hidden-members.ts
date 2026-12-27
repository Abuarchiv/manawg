import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';
import { useT } from '~/lib/i18n';

/** Whose texts this phone does not show. The list never leaves the phone. */
const HIDDEN_KEY = 'manawg:hidden-members';

let hidden: ReadonlySet<string> = new Set();
const listeners = new Set<() => void>();

function apply(next: ReadonlySet<string>) {
	hidden = next;
	for (const listener of listeners) listener();
}

const loaded = AsyncStorage.getItem(HIDDEN_KEY)
	.then((stored) => {
		const ids: unknown = JSON.parse(stored ?? '[]');
		if (Array.isArray(ids)) apply(new Set(ids.filter((id) => typeof id === 'string')));
	})
	.catch(() => {});

async function change(edit: (ids: Set<string>) => void) {
	// A tap before the list is read must not overwrite it.
	await loaded;
	const next = new Set(hidden);
	edit(next);
	apply(next);
	await AsyncStorage.setItem(HIDDEN_KEY, JSON.stringify([...next])).catch(() => {});
}

function subscribe(listener: () => void) {
	listeners.add(listener);
	return () => {
		listeners.delete(listener);
	};
}

/** The members whose texts are replaced on this phone, and the way to change that. */
export function useHiddenMembers() {
	return {
		hidden: useSyncExternalStore(subscribe, () => hidden),
		hide: (id: string) => void change((ids) => ids.add(id)),
		show: (id: string) => void change((ids) => ids.delete(id)),
	};
}

/**
 * The text to show for an entry: its own, or "Hidden" when it comes from a hidden member. Amounts,
 * dates and names stay, or the balances could not be followed any more.
 */
export function useShownText(): (memberId: string | null | undefined, text: string) => string {
	const t = useT();
	const { hidden: ids } = useHiddenMembers();
	return (memberId, text) => (memberId && ids.has(memberId) ? t('native.hidden') : text);
}
