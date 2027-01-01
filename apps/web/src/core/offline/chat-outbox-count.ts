import { safeLocalStorage } from '@/core/utils/browser';

// Apart from the drafts on purpose: the sign-out needs only the count, not the draft code.

/** Storage key of the messages that wait to be sent. */
export function chatOutboxKey(draftKey: string): string {
	return `${draftKey}:outbox`;
}

/** Messages of all flats on this device that wait outside the offline queue. */
export function countUnsentChatMessages(): number {
	return Object.entries(safeLocalStorage() ?? {})
		.filter(([key]) => key.startsWith('manawg:draft:') && key.endsWith(chatOutboxKey(':chat')))
		.reduce((sum, [, raw]) => {
			try {
				const items = JSON.parse(raw)?.items;
				return sum + (Array.isArray(items) ? items.length : 0);
			} catch {
				return sum;
			}
		}, 0);
}
