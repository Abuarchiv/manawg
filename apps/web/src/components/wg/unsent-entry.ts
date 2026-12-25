import { discardQueuedEntry } from '@/core/offline/offline-client';
import { isPendingImageToken, removePendingImage } from '@/core/offline/offline-images';
import type { OfflineAction } from '@/core/offline/offline-queue';
import type { Locale } from '@/shared/i18n/locale';
import { choreThing, eventThing, expenseThing, groceryThing, type Thing } from '@/shared/things';

/** The photo of what an entry is about, found by the words it carries. */
export function entryThing(type: OfflineAction['type'], words: string, ui: Locale): Thing {
	if (type.startsWith('shopping.')) return groceryThing(words, ui) ?? 'tote';
	if (type.startsWith('chore.')) return choreThing(words, ui);
	if (type === 'absence.create') return 'suitcase';
	if (type === 'announcement.create') return eventThing(words, ui) ?? 'mailbox';
	return expenseThing(words, ui);
}

/** The photo of an entry waits on the device as well. */
export function dropEntryPhoto(entry: OfflineAction): void {
	const { imageUrl } = entry.payload;
	if (typeof imageUrl === 'string' && isPendingImageToken(imageUrl)) {
		void removePendingImage(imageUrl, entry.memberId).catch(() => undefined);
	}
}

/** Throws an entry away with its photo; false when the browser blocks its storage. */
export async function discardEntry(entry: OfflineAction): Promise<boolean> {
	if ((await discardQueuedEntry(entry.shareCode, entry.id)) === 'storage_blocked') return false;
	dropEntryPhoto(entry);
	return true;
}
