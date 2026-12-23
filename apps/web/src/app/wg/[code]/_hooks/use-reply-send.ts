'use client';

import { useTranslations } from 'next-intl';
import { useRef, useState } from 'react';
import { useToast } from '@/components/ui/Toast';
import { useWg } from '@/components/wg/WgContextProvider';
import type { Story } from '@/composition/stories';
import { explainChatError } from '@/features/chat/chat-errors';
import { type PendingChatSend, postChatMessage } from '@/features/chat/chat-send';
import { useMessage } from '@/shared/i18n/message';

/** Answers an entry in the flat's chat, with the person mentioned and the entry quoted. */
export function useReplySend(story: Story) {
	const t = useTranslations('home.stories');
	const message = useMessage();
	const toast = useToast();
	const { wg, identity } = useWg();
	const [sending, setSending] = useState(false);
	const pending = useRef<PendingChatSend>({ current: null });

	/** Resolves to whether the reply reached the chat; a failure is already told as a toast. */
	async function send(reply: string): Promise<boolean> {
		if (!reply || sending) return false;
		setSending(true);
		const result = await postChatMessage(
			{
				body: t('replyBody', {
					name: story.memberName,
					subject: story.subjects.join(', '),
					reply,
				}),
				mentionMemberIds: [story.memberId],
				replyToMessageId: null,
			},
			{
				messagesUrl: `/api/wg/${encodeURIComponent(wg.shareCode)}/chat/messages`,
				memberId: identity.memberId,
				pending: pending.current,
				// Kept in memory only: a reply left behind is not sent again after a reload.
				persistPending: () => true,
			},
		);
		setSending(false);
		if (!result.ok)
			toast.error(
				result.reason === 'rejected'
					? message(explainChatError('send', result.error))
					: t('replyFailed'),
			);
		return result.ok;
	}

	return { sending, send };
}
