import AsyncStorage from '@react-native-async-storage/async-storage';
import type { QueryClient } from '@tanstack/react-query';
import Constants from 'expo-constants';
import type { Flat } from '~/lib/session';

/**
 * The flats of the account and the last answers about them, kept on the phone: the app opens with
 * them at once, also without a connection, and replaces them as soon as the server answers.
 */
const FLATS_KEY = 'manawg:kept-flats';
const LIST_PREFIX = 'manawg:kept:';
/** What the tabs wait for before they show anything; one that is missing here keeps its tab empty. */
const LISTS = [
	'dashboard',
	'announcements',
	'shopping',
	'chores',
	'absences',
	'expenses',
	'members',
];
/** Android reads at most 2 MB at once, so a longer history is not kept. */
const MAX_LENGTH = 900_000;
/** Another version of the app may expect other fields. */
const VERSION = Constants.expoConfig?.version ?? '';

/** Codes of the flats whose answers may be kept; none while nobody is signed in. */
let codes: ReadonlySet<string> = new Set();
const written = new Map<string, unknown>();

const listKey = (code: string, resource: string) => `${LIST_PREFIX}${code}:${resource}`;

/** Drops what is kept of every flat but these. */
async function forgetListsExcept(kept: ReadonlySet<string>): Promise<void> {
	const wanted = new Set([...kept].flatMap((code) => LISTS.map((list) => listKey(code, list))));
	const stored = await AsyncStorage.getAllKeys();
	const old = stored.filter((key) => key.startsWith(LIST_PREFIX) && !wanted.has(key));
	for (const key of old) written.delete(key);
	if (old.length > 0) await AsyncStorage.multiRemove(old);
}

export async function keepFlats(flats: readonly Flat[]): Promise<void> {
	codes = new Set(flats.map(({ code }) => code));
	try {
		await AsyncStorage.setItem(FLATS_KEY, JSON.stringify({ version: VERSION, flats }));
		await forgetListsExcept(codes);
	} catch {}
}

/** After signing out nothing about the flats stays on the phone. */
export async function forgetKeptState(): Promise<void> {
	codes = new Set();
	try {
		await AsyncStorage.removeItem(FLATS_KEY);
		await forgetListsExcept(codes);
	} catch {}
}

/** Puts the kept answers into the cache and returns the flats; none when nothing fitting is there. */
export async function readKeptState(client: QueryClient): Promise<Flat[]> {
	try {
		const stored = JSON.parse((await AsyncStorage.getItem(FLATS_KEY)) ?? 'null');
		if (stored?.version !== VERSION) return [];
		const flats: Flat[] = stored.flats;
		codes = new Set(flats.map(({ code }) => code));
		await Promise.all(
			flats.flatMap(({ code }) =>
				LISTS.map(async (resource) => {
					const key = listKey(code, resource);
					const list = JSON.parse((await AsyncStorage.getItem(key)) ?? 'null');
					if (list?.version !== VERSION) return;
					written.set(key, list.data);
					client.setQueryData(['flat', code, resource], list.data, { updatedAt: list.at });
				}),
			),
		);
		return flats;
	} catch {
		return [];
	}
}

/** Keeps every new answer about a flat of the account. */
export function keepAnswers(client: QueryClient): () => void {
	return client.getQueryCache().subscribe((event) => {
		if (event.type !== 'updated' || event.action.type !== 'success') return;
		const { queryKey, state } = event.query;
		const [scope, code, resource] = queryKey as string[];
		if (scope !== 'flat' || queryKey.length !== 3 || !code || !resource) return;
		if (!codes.has(code) || !LISTS.includes(resource)) return;
		const key = listKey(code, resource);
		// An answer like the one before keeps its object.
		if (written.get(key) === state.data) return;
		written.set(key, state.data);
		const text = JSON.stringify({ version: VERSION, at: state.dataUpdatedAt, data: state.data });
		const done =
			text.length > MAX_LENGTH ? AsyncStorage.removeItem(key) : AsyncStorage.setItem(key, text);
		done.catch(() => {});
	});
}
