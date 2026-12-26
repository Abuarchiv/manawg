import { todayInputValue } from '@/core/utils/local-date';
import { buildAnnouncementPrefill } from '@/features/announcements/announcement-prefill';
import type { Locale } from '@/shared/i18n/locale';
import { parseWhen } from '@/shared/lib/parse-when';
import { splitShoppingList } from '@/shared/lib/split-shopping-list';
import { groceryThing } from '@/shared/things';

export type ReuseTarget = 'expense' | 'calendar' | 'shopping';

/** A list travels in the address of the shopping page, which has to stay short. */
const LIST_TEXT_MAX = 1000;

/** At least two entries that are known groceries; a question asks rather than lists. */
export function isShoppingList(text: string, locale: Locale): boolean {
	if (text.length > LIST_TEXT_MAX || text.includes('?')) return false;
	return splitShoppingList(text).filter((entry) => groceryThing(entry, locale)).length >= 2;
}

/** Where a text most likely goes on; only for the order of the choices. */
export function guessReuseTarget(text: string, now: Date, locale: Locale): ReuseTarget | null {
	if (buildAnnouncementPrefill(text, locale).amountStr) return 'expense';
	const when = parseWhen(text, now, locale);
	// "Today" alone is how people talk, not an appointment.
	if (when && (when.time !== null || when.day !== todayInputValue(now))) return 'calendar';
	return isShoppingList(text, locale) ? 'shopping' : null;
}
