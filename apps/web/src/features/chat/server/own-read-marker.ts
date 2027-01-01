import 'server-only';
import { and, eq } from 'drizzle-orm';
import { db, wgChatMessages, wgChatReads, wgMembers } from '@/core/db';

/**
 * The member's last read message. Who never opened the chat has read up to the day they moved in,
 * by the same rule as the unread count.
 */
export async function loadOwnReadMarker(
	wgId: string,
	memberId: string,
): Promise<{ messageId: string; createdAt: Date } | null> {
	const [marker] = await db
		.select({ messageId: wgChatMessages.id, createdAt: wgChatMessages.createdAt })
		.from(wgChatReads)
		.innerJoin(wgChatMessages, eq(wgChatMessages.id, wgChatReads.lastReadMessageId))
		.where(and(eq(wgChatReads.wgId, wgId), eq(wgChatReads.memberId, memberId)))
		.limit(1);
	if (marker) return marker;
	const [member] = await db
		.select({ createdAt: wgMembers.createdAt })
		.from(wgMembers)
		.where(eq(wgMembers.id, memberId))
		.limit(1);
	return member ? { messageId: '', createdAt: member.createdAt } : null;
}
