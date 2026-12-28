import { todayInputValue } from '@/core/utils/local-date';
import { splitShoppingList } from '@/core/utils/split-shopping-list';
import { buildAnnouncementPrefill } from '@/features/announcements/announcement-prefill';
import type { Locale } from '@/shared/i18n/locale';
import { parseWhen } from '@/shared/lib/parse-when';
import { groceryThing } from '@/shared/things';

export type ReuseTarget = 'expense' | 'calendar' | 'shopping';

function knownGroceries(text: string, locale: Locale): number {
	return splitShoppingList(text).filter((entry) => groceryThing(entry, locale)).length;
}

/** At least two of the entries are known groceries; a question asks rather than lists. */
export function isShoppingList(text: string, locale: Locale): boolean {
	return !text.includes('?') && knownGroceries(text, locale) >= 2;
}

/**
 * Goes to the shopping page as a list: two groceries, or two entries on lines of their own. A
 * comma in a sentence alone does not make a list.
 */
export function isList(text: string, locale: Locale): boolean {
	if (isShoppingList(text, locale)) return true;
	const lines = /[\n\r]/.test(text.trim());
	return lines && !text.includes('?') && splitShoppingList(text).length >= 2;
}

/** Where a text most likely goes on; only for the order of the choices. */
export function guessReuseTarget(
	text: string,
	now: Date,
	currency: string,
	locale: Locale,
): ReuseTarget | null {
	if (buildAnnouncementPrefill(text, currency, locale).amountStr) return 'expense';
	const when = parseWhen(text, now, locale);
	// "Today" alone is how people talk, not an appointment.
	if (when && (when.time !== null || when.day !== todayInputValue(now))) return 'calendar';
	return isShoppingList(text, locale) ? 'shopping' : null;
}
