import { todayInputValue } from '@/core/utils/local-date';
import { buildAnnouncementPrefill } from '@/features/announcements/announcement-prefill';
import type { Locale } from '@/shared/i18n/locale';
import { parseWhen } from '@/shared/lib/parse-when';
import { splitShoppingList } from '@/shared/lib/split-shopping-list';
import { groceryThing } from '@/shared/things';

export type ReuseTarget = 'expense' | 'calendar' | 'shopping';

/** Two entries or more go to the shopping page as a list; a question asks rather than lists. */
export function isList(text: string): boolean {
	return !text.includes('?') && splitShoppingList(text).length >= 2;
}

/** At least two of the entries are known groceries. */
export function isShoppingList(text: string, locale: Locale): boolean {
	const known = splitShoppingList(text).filter((entry) => groceryThing(entry, locale));
	return isList(text) && known.length >= 2;
}

/** Where a text most likely goes on; only for the order of the choices. */
export function guessReuseTarget(text: string, now: Date, locale: Locale): ReuseTarget | null {
	if (buildAnnouncementPrefill(text, locale).amountStr) return 'expense';
	const when = parseWhen(text, now, locale);
	// "Today" alone is how people talk, not an appointment.
	if (when && (when.time !== null || when.day !== todayInputValue(now))) return 'calendar';
	return isShoppingList(text, locale) ? 'shopping' : null;
}
