import { splitShoppingList } from '@/core/utils/split-shopping-list';
import { NAME_MAX } from '@/features/shopping/components/constants';
import type { ShoppingItem } from '@/features/shopping/components/shopping-types';
import { parseShoppingInput } from '@/features/shopping/parse-shopping-input';
import type { Locale } from '@/shared/i18n/locale';

/** One pasted list stays well under the write limit of one minute. */
export const PASTE_MAX = 25;

export type ShoppingPasteRow = { name: string; quantity: string | null };
export type ShoppingPastePlan = { rows: ShoppingPasteRow[]; onList: string[]; rest: number };

/** The server's duplicate rule: `lower(btrim(name))`. */
const nameKey = (name: string): string => name.trim().toLowerCase();

/** null when the text holds fewer than two entries: the field takes the paste as usual. */
export function planShoppingPaste(
	text: string,
	locale: Locale,
	items: readonly Pick<ShoppingItem, 'name' | 'boughtAt'>[],
): ShoppingPastePlan | null {
	const entries = splitShoppingList(text);
	if (entries.length < 2) return null;
	const open = new Set(items.filter((item) => !item.boughtAt).map((item) => nameKey(item.name)));
	const seen = new Set<string>();
	const rows: ShoppingPasteRow[] = [];
	const onList: string[] = [];
	for (const entry of entries) {
		const parsed = parseShoppingInput(entry, locale);
		const name = parsed.name.slice(0, NAME_MAX).trim();
		const key = nameKey(name);
		if (seen.has(key)) continue;
		seen.add(key);
		if (open.has(key)) onList.push(name);
		else rows.push({ name, quantity: parsed.quantity });
	}
	return { rows: rows.slice(0, PASTE_MAX), onList, rest: Math.max(0, rows.length - PASTE_MAX) };
}

/**
 * The items in a line typed by hand. A lowercase word behind the only comma describes the item
 * ("Milch, laktosefrei"), and so does an amount ("Eier, 10 Stück").
 */
export function typedItems(text: string): string[] {
	const entries = splitShoppingList(text);
	const [first = '', second = ''] = entries;
	const describes = /^\p{Lu}/u.test(first) && /^(?:\p{Ll}|\d+\s*\S*$)/u.test(second);
	return entries.length === 2 && describes ? [text.trim()] : entries;
}

/** The same text for the one-line field: line breaks become commas. */
export function pasteAsText(text: string): string {
	return text
		.split(/[\n\r]+/)
		.map((line) => line.trim())
		.filter(Boolean)
		.join(', ')
		.slice(0, NAME_MAX);
}
