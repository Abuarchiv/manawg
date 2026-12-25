import type { ShoppingItem } from '@/features/shopping/components/shopping-types';

/** As many as are still quick to scan while typing. */
const MAX_MATCHES = 6;

export interface NameMatch {
	name: string;
	/** The amount of the last time it was on the list. */
	quantity: string | null;
}

const key = (name: string) => name.trim().toLocaleLowerCase();

/**
 * Names matching the typed text: everything the loaded history knows, most often bought first, then
 * other suggestions. What is open on the list is left out.
 */
export function matchNames(
	items: readonly ShoppingItem[],
	suggestions: readonly string[],
	typed: string,
): NameMatch[] {
	const query = key(typed);
	const open = new Set(
		items.filter((item) => item.boughtAt === null).map((item) => key(item.name)),
	);
	const known = new Map<string, NameMatch & { times: number; last: string }>();
	for (const item of items) {
		const id = key(item.name);
		if (item.boughtAt === null || open.has(id) || !id.includes(query)) continue;
		const seen = known.get(id);
		const newer = !seen || item.boughtAt > seen.last;
		known.set(id, {
			name: newer ? item.name : seen.name,
			quantity: newer ? item.quantity : seen.quantity,
			last: newer ? item.boughtAt : seen.last,
			times: (seen?.times ?? 0) + 1,
		});
	}
	const matches: NameMatch[] = [...known.values()]
		.sort((a, b) => b.times - a.times || b.last.localeCompare(a.last))
		.map(({ name, quantity }) => ({ name, quantity }));
	for (const name of suggestions) {
		const id = key(name);
		if (id.includes(query) && !open.has(id) && !known.has(id))
			matches.push({ name, quantity: null });
	}
	return matches.slice(0, MAX_MATCHES);
}
