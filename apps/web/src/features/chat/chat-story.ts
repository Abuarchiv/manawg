import type { Locale } from '@/shared/i18n/locale';
import { STANDALONE } from '@/shared/i18n/standalone';
import { choreThing, expenseThing, groceryThing, type Thing } from '@/shared/things';
import { postThing } from '@/shared/things/post-thing';

export interface StoryReply {
	/** Whose story it was. */
	name: string;
	/** What the story showed, e.g. "Brot" or the start of a note. */
	subject: string;
	reply: string;
}

const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Replies to a story arrive as text: `home.stories.replyBody` in the language of the writer, which
 * may differ from the reader's. One pattern per language, built from the template after `@{name}`.
 */
const PATTERNS = Object.values(STANDALONE).map(({ story }) => {
	const afterName = story.replyBody.slice(story.replyBody.indexOf('@{name}') + '@{name}'.length);
	const source = escapeRegExp(afterName)
		.replace(escapeRegExp('{subject}'), '(?<subject>[\\s\\S]+?)')
		.replace(escapeRegExp('{reply}'), '(?<reply>[\\s\\S]+)');
	return new RegExp(`^${source}$`);
});

/** The parts of a story reply, or null for any other text, which is then shown as it was written. */
export function parseStoryReply(body: string | null, names: readonly string[]): StoryReply | null {
	if (!body?.startsWith('@')) return null;
	const name = names
		.filter((candidate) => candidate && body.startsWith(`@${candidate} `))
		.sort((a, b) => b.length - a.length)[0];
	if (!name) return null;
	const rest = body.slice(name.length + 1);
	for (const pattern of PATTERNS) {
		const { subject, reply } = pattern.exec(rest)?.groups ?? {};
		if (subject && reply) return { name, subject, reply };
	}
	return null;
}

/** What was written, without the story it answers; for the places that quote a message in a line. */
export function writtenText(body: string | null, names: readonly string[]): string | null {
	return parseStoryReply(body, names)?.reply ?? body;
}

/** A chore or expense is named in a few words; anything longer is the text of a note. */
const NOTE_MIN = 40;

/** The photo for a story. The message carries only its text, so it is read off the things named there. */
export function storyPicture(subject: string, ui: Locale): Thing | undefined {
	const first = subject.split(', ')[0] ?? subject;
	if (first.length >= NOTE_MIN) return postThing(subject, ui);
	const chore = choreThing(first, ui);
	const expense = expenseThing(first, ui);
	return (
		groceryThing(first, ui) ??
		(chore !== 'gloves' && chore !== 'tote' ? chore : undefined) ??
		(expense !== 'receipt' ? expense : postThing(first, ui))
	);
}
