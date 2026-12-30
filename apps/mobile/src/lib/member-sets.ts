import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';

type Sets = ReadonlyMap<string, ReadonlySet<string>>;

/**
 * A set for each member who uses this phone, so the next person to sign in on it starts with their
 * own. It never leaves the phone.
 */
export function memberSets(storageKey: string) {
	/** Null until the phone has read them. */
	let sets: Sets | null = null;
	const listeners = new Set<() => void>();

	function apply(next: Sets) {
		sets = next;
		for (const listener of listeners) listener();
	}

	const loaded = AsyncStorage.getItem(storageKey)
		.then((stored) => {
			const saved: Record<string, string[]> = JSON.parse(stored ?? '{}');
			apply(new Map(Object.entries(saved).map(([member, items]) => [member, new Set(items)])));
		})
		.catch(() => apply(new Map()));

	async function change(edit: (next: Map<string, ReadonlySet<string>>) => void) {
		// A tap before the sets are read must not overwrite them.
		await loaded;
		const next = new Map(sets);
		edit(next);
		apply(next);
		const saved = Object.fromEntries([...next].map(([member, items]) => [member, [...items]]));
		await AsyncStorage.setItem(storageKey, JSON.stringify(saved)).catch(() => {});
	}

	function subscribe(listener: () => void) {
		listeners.add(listener);
		return () => {
			listeners.delete(listener);
		};
	}

	return {
		/** Null until it is read; undefined for a member without one. */
		useSet: (member: string) =>
			useSyncExternalStore(subscribe, () => (sets ? sets.get(member) : null)),
		add: (member: string, items: readonly string[]) =>
			change((next) => next.set(member, new Set([...(next.get(member) ?? []), ...items]))),
		remove: (member: string, item: string) =>
			change((next) =>
				next.set(member, new Set([...(next.get(member) ?? [])].filter((other) => other !== item))),
			),
		/** Drops the sets of an account that is gone, by its members in the flats. */
		forget: (members: readonly string[]) =>
			change((next) => {
				for (const member of members) next.delete(member);
			}),
	};
}
