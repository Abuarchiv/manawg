import { useEffect, useRef, useState } from 'react';
import { readDraft, removeDraft, writeDraft } from '@/core/offline/drafts';
import type { Message } from '@/shared/i18n/message';
import { haptic } from '@/shared/lib/haptics';
import type { BubbleMessage } from '../chat-types';

interface BubbleActionsOptions {
	message: BubbleMessage;
	/** What the sender can edit: the body without the quote in front of it. */
	text: string;
	draftKey: string;
	onReact: (messageId: string, emoji: string) => Promise<Message | null>;
	onUnreact: (messageId: string, emoji: string) => Promise<Message | null>;
	onEdit: (messageId: string, next: string) => Promise<Message | null>;
	onDelete: (messageId: string) => Promise<Message | null>;
}

/**
 * State of one message bubble: the edit draft (kept in local storage until saved or cancelled) and
 * the reaction in flight. One request at a time per bubble.
 */
export function useMessageBubbleActions({
	message,
	text,
	draftKey,
	onReact,
	onUnreact,
	onEdit,
	onDelete,
}: BubbleActionsOptions) {
	const [editing, setEditing] = useState(false);
	const [draft, setDraft] = useState(text);
	const [hasDraft, setHasDraft] = useState(false);
	const [pending, setPending] = useState(false);
	const [reactionPending, setReactionPending] = useState<string | null>(null);
	const [error, setError] = useState<Message | null>(null);
	const pendingRef = useRef(false);
	const reactionRef = useRef(false);

	useEffect(() => {
		const saved = readDraft<{ body?: string }>(draftKey);
		// A draft identical to the stored message is no unsaved change.
		if (typeof saved?.body === 'string' && saved.body !== text) {
			setDraft(saved.body);
			setHasDraft(true);
		}
	}, [draftKey, text]);

	function changeDraft(value: string) {
		setDraft(value);
		setHasDraft(true);
		writeDraft(draftKey, { body: value });
	}

	function startEdit() {
		if (!hasDraft) setDraft(text);
		setError(null);
		setEditing(true);
	}

	function cancelEdit() {
		setEditing(false);
		setHasDraft(false);
		removeDraft(draftKey);
	}

	async function runExclusive(request: () => Promise<void>) {
		if (pendingRef.current) return;
		pendingRef.current = true;
		setPending(true);
		setError(null);
		try {
			await request();
		} finally {
			pendingRef.current = false;
			setPending(false);
		}
	}

	async function saveEdit() {
		const next = draft.trim();
		if (!next || pendingRef.current) return;
		// Unchanged text sends no PATCH; it would mark the message as edited for no reason.
		if (next === text.trim()) {
			cancelEdit();
			return;
		}
		await runExclusive(async () => {
			const failure = await onEdit(message.id, next);
			if (failure === null) {
				setEditing(false);
				setHasDraft(false);
				removeDraft(draftKey);
			} else setError({ key: 'chat.errors.textKept', values: { error: failure } });
		});
	}

	async function remove() {
		await runExclusive(async () => {
			const failure = await onDelete(message.id);
			if (failure === null) removeDraft(draftKey);
			else setError(failure);
		});
	}

	/** Resolves with the reason when the reaction was not saved. */
	async function toggleReaction(emoji: string, mine: boolean): Promise<Message | null> {
		if (reactionRef.current) return null;
		reactionRef.current = true;
		setReactionPending(emoji);
		haptic('selection');
		try {
			return await (mine ? onUnreact(message.id, emoji) : onReact(message.id, emoji));
		} finally {
			reactionRef.current = false;
			setReactionPending(null);
		}
	}

	return {
		editing,
		draft,
		hasDraft,
		pending,
		pendingRef,
		reactionPending,
		error,
		clearError: () => setError(null),
		changeDraft,
		startEdit,
		cancelEdit,
		saveEdit,
		remove,
		toggleReaction,
	};
}
