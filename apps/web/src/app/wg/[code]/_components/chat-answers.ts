import type { PostAnswer } from '@/composition/activity-types';
import type { Story } from '@/composition/stories';
import { berlinDayKey } from '@/core/utils/berlin-day';
import { parseStoryReply } from '@/features/chat/chat-story';

const dayOf = (iso: string) => berlinDayKey(new Date(iso));

/** A shopping trip grows during its day, so the day names it and not the last thing bought. */
export const storyKey = ({ memberId, kind, timestamp }: Story): string =>
	`${memberId}:${kind}:${kind === 'shopping' ? dayOf(timestamp) : timestamp}`;

interface ChatMessage {
	senderMemberId: string | null;
	body: string | null;
	createdAt: string;
}

/**
 * The replies that went to the flat's chat, sorted by the entry they quote. A message carries only
 * the text of the entry, so it belongs to the newest one of that person that reads the same and is
 * not younger than the message.
 */
export function chatAnswers(
	messages: readonly ChatMessage[],
	members: ReadonlyArray<{ id: string; name: string }>,
	told: readonly Story[],
): ReadonlyMap<string, PostAnswer[]> {
	const names = members.map((member) => member.name);
	const answers = new Map<string, PostAnswer[]>();
	for (const { senderMemberId, body, createdAt } of messages) {
		const parsed = parseStoryReply(body, names);
		const sender = members.find((member) => member.id === senderMemberId);
		if (!parsed || !sender) continue;
		const story = told.find((entry) => {
			if (entry.memberName !== parsed.name || entry.kind === 'announcement') return false;
			const subject = entry.subjects.join(', ');
			// What was bought later that day stands in front of what the reply quotes.
			return entry.kind === 'shopping'
				? subject.endsWith(parsed.subject) && dayOf(entry.timestamp) <= dayOf(createdAt)
				: subject === parsed.subject && entry.timestamp <= createdAt;
		});
		if (!story) continue;
		const key = storyKey(story);
		answers.set(key, [
			...(answers.get(key) ?? []),
			{ memberName: sender.name, text: parsed.reply, timestamp: createdAt },
		]);
	}
	return answers;
}
