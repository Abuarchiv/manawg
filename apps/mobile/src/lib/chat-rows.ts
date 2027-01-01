import { SYSTEM_MESSAGE_KIND } from '@/core/feed-kinds';
import { parseStoryReply } from '@/features/chat/chat-story';
import type { BubbleMessage } from '@/features/chat/chat-types';

/** One message with everything about its place in the history. */
export type ChatRow = {
	message: BubbleMessage;
	/** Set on the first message of a day, whose name goes above it. */
	day: Date | null;
	/** Set on the first unread message; null when some of them may lie before the loaded page. */
	unread: { count: number | null } | undefined;
	/** First and last message of a run by the same person: the name on top, the face below. */
	startsRun: boolean;
	endsRun: boolean;
	/** One line instead of a poster, for all but the first few events in a row. */
	compact: boolean;
};

const RUN_WINDOW_MS = 5 * 60 * 1000;
const POSTERS_IN_A_ROW = 2;
const POSTER_KINDS: ReadonlySet<string> = new Set(['expense.created', 'chore.completed']);

const dayOf = (message: BubbleMessage) => new Date(message.createdAt).toDateString();

/**
 * The history as rows, oldest first, by the rules of `MessageList` in the web app. A withdrawn
 * system notice leaves no trace, unlike a deleted message.
 */
export function chatRows(
	messages: readonly BubbleMessage[],
	{
		names,
		viewerId,
		firstUnreadId,
		hasMoreOlder,
	}: {
		names: readonly string[];
		viewerId: string;
		firstUnreadId: string | null;
		hasMoreOlder: boolean;
	},
): ChatRow[] {
	const shown = messages.filter(
		(message) => !(message.kind === SYSTEM_MESSAGE_KIND && message.deletedAt),
	);

	/** Same person within a few minutes, unless a day, the unread line or a quote lies between. */
	const continues = (previous: BubbleMessage | undefined, current: BubbleMessage | undefined) => {
		if (!previous || !current || current.id === firstUnreadId) return false;
		const gap = Date.parse(current.createdAt) - Date.parse(previous.createdAt);
		return (
			previous.kind !== SYSTEM_MESSAGE_KIND &&
			current.kind !== SYSTEM_MESSAGE_KIND &&
			previous.senderMemberId !== null &&
			previous.senderMemberId === current.senderMemberId &&
			gap >= 0 &&
			gap <= RUN_WINDOW_MS &&
			dayOf(previous) === dayOf(current) &&
			!parseStoryReply(current.body, names)
		);
	};
	const isNews = (message: BubbleMessage) =>
		!message.deletedAt &&
		(message.senderMemberId ?? message.systemPayload?.actorMemberId) !== viewerId;

	return shown.map((message, index) => {
		const previous = shown[index - 1];
		const opensDay = !previous || dayOf(previous) !== dayOf(message);
		const posters = shown
			.slice(Math.max(0, index - POSTERS_IN_A_ROW), index)
			.filter(
				(earlier) =>
					POSTER_KINDS.has(earlier.systemKind ?? '') && dayOf(earlier) === dayOf(message),
			);
		return {
			message,
			day: opensDay ? new Date(message.createdAt) : null,
			unread:
				message.id === firstUnreadId
					? { count: index === 0 && hasMoreOlder ? null : shown.slice(index).filter(isNews).length }
					: undefined,
			startsRun: !continues(previous, message),
			endsRun: !continues(message, shown[index + 1]),
			compact: posters.length >= POSTERS_IN_A_ROW,
		};
	});
}
