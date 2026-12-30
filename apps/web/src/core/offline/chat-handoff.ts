import { safeLocalStorage } from '@/core/utils/browser';
import { readDraft, removeDraft, writeDraft } from './drafts';

/** Storage key of the chat composer draft. */
export function chatDraftKey(shareCode: string, memberId: string): string {
	return `manawg:draft:${shareCode}:${memberId}:chat`;
}

/** Leaves a line for the chat composer; it puts it below its draft when it opens. */
export function leaveLineForChat(shareCode: string, memberId: string, line: string): void {
	writeDraft(`${chatDraftKey(shareCode, memberId)}:line`, { line });
}

/** The line left for this draft, if any; it is handed out once. */
export function takeLineForChat(draftKey: string): string | null {
	const key = `${draftKey}:line`;
	const saved = readDraft<{ line?: unknown }>(key);
	removeDraft(key);
	return typeof saved?.line === 'string' ? saved.line : null;
}

/** Storage key of the messages that wait to be sent. */
export function chatOutboxKey(draftKey: string): string {
	return `${draftKey}:outbox`;
}

/** Messages of all flats on this device that wait outside the offline queue. */
export function countUnsentChatMessages(): number {
	return Object.keys(safeLocalStorage() ?? {})
		.filter((key) => key.startsWith('manawg:draft:') && key.endsWith(chatOutboxKey(':chat')))
		.reduce((sum, key) => {
			const items = readDraft<{ items?: unknown }>(key)?.items;
			return sum + (Array.isArray(items) ? items.length : 0);
		}, 0);
}
