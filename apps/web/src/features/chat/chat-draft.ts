import { chatDraftKey, takeLineForChat } from '@/core/offline/chat-handoff';
import { readDraft, writeDraft } from '@/core/offline/drafts';
import { isRecord } from '@/core/utils/is-record';
import type { PendingChatSendRequest } from './chat-send';

export function chatEditDraftKey(shareCode: string, memberId: string, messageId: string): string {
	return `${chatDraftKey(shareCode, memberId)}:edit:${messageId}`;
}

/** What the composer keeps between visits: text, reply target and any uncertain send. */
export interface ChatDraft {
	body: string;
	replyToMessageId: string | null;
	pendingSend?: PendingChatSendRequest | null;
}

export function parsePendingSend(value: unknown): PendingChatSendRequest | null {
	if (!isRecord(value) || typeof value.fingerprint !== 'string' || typeof value.key !== 'string') {
		return null;
	}
	return {
		fingerprint: value.fingerprint,
		key: value.key,
		createdAtMs:
			typeof value.createdAtMs === 'number' && Number.isFinite(value.createdAtMs)
				? value.createdAtMs
				: null,
	};
}

export function readChatDraft(draftKey: string, bodyMax: number): ChatDraft {
	const saved = readDraft<{ body?: string; replyToMessageId?: string; pendingSend?: unknown }>(
		draftKey,
	);
	return {
		body: typeof saved?.body === 'string' ? saved.body.slice(0, bodyMax) : '',
		replyToMessageId: typeof saved?.replyToMessageId === 'string' ? saved.replyToMessageId : null,
		pendingSend: parsePendingSend(saved?.pendingSend),
	};
}

/** Stores the draft; false when the browser refused it. */
export function writeChatDraft(draftKey: string, draft: ChatDraft): boolean {
	const pendingSend =
		draft.pendingSend === undefined
			? parsePendingSend(readDraft<{ pendingSend?: unknown }>(draftKey)?.pendingSend)
			: parsePendingSend(draft.pendingSend);
	return writeDraft(draftKey, {
		body: draft.body,
		replyToMessageId: draft.replyToMessageId,
		...(pendingSend ? { pendingSend } : {}),
	});
}

/**
 * The draft as the composer opens it. A line left by another page goes below what is already there,
 * unless that would be too long; nothing is sent.
 */
export function openChatDraft(
	draftKey: string,
	bodyMax: number,
): ChatDraft & { handedOver: boolean } {
	const draft = readChatDraft(draftKey, bodyMax);
	const line = takeLineForChat(draftKey);
	if (line === null) return { ...draft, handedOver: false };
	const body = draft.body ? `${draft.body}\n${line}` : line;
	if (body.length > bodyMax) return { ...draft, handedOver: true };
	writeChatDraft(draftKey, { body, replyToMessageId: draft.replyToMessageId });
	return { ...draft, body, handedOver: true };
}
