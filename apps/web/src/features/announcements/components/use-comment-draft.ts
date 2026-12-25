import { useEffect, useState } from 'react';
import { readDraft, removeDraft, writeDraft } from '@/core/offline/drafts';
import { isRestorableDraft } from '@/features/announcements/announcement-edits';

// Comment input survives closing the conversation, filtering a card, and route changes.
// Keys include the household, member and post/comment; no shared draft context.
export function useCommentDraft(key: string, initial = '') {
	const [draft, setDraft] = useState(initial);
	const [restored, setRestored] = useState(false);
	useEffect(() => {
		const saved = readDraft<{ content?: string }>(key);
		if (isRestorableDraft(saved, initial)) {
			setDraft(saved.content);
			setRestored(true);
		} else if (saved) removeDraft(key);
	}, [key, initial]);
	function change(value: string) {
		setDraft(value);
		setRestored(Boolean(value));
		if (value) writeDraft(key, { content: value });
		else removeDraft(key);
	}
	function clear() {
		setDraft('');
		setRestored(false);
		removeDraft(key);
	}
	return { draft, change, clear, restored };
}
