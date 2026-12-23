import { choreThing, expenseThing, groceryThing, type Thing } from '@/shared/things';
import { postThing } from '@/shared/things/post-thing';

export interface StoryReply {
	/** Whose story it was. */
	name: string;
	/** What the story showed, e.g. "Brot" or the start of a note. */
	subject: string;
	reply: string;
}

/**
 * Replies to a story arrive as text: `home.stories.replyBody` in the language of the writer. The
 * patterns mirror the three catalogs; chat-story.test.ts fails when one of them changes.
 */
const PATTERNS = [
	/^ zu „([\s\S]+?)“: ([\s\S]+)$/,
	/^ about “([\s\S]+?)”: ([\s\S]+)$/,
	/^ sobre «([\s\S]+?)»: ([\s\S]+)$/,
];

/** The parts of a story reply, or null for any other text, which is then shown as it was written. */
export function parseStoryReply(body: string | null, names: readonly string[]): StoryReply | null {
	if (!body?.startsWith('@')) return null;
	const name = names
		.filter((candidate) => candidate && body.startsWith(`@${candidate} `))
		.sort((a, b) => b.length - a.length)[0];
	if (!name) return null;
	const rest = body.slice(name.length + 1);
	for (const pattern of PATTERNS) {
		const [, subject, reply] = pattern.exec(rest) ?? [];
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
export function storyPicture(subject: string): Thing | undefined {
	const first = subject.split(', ')[0] ?? subject;
	if (first.length >= NOTE_MIN) return postThing(subject);
	const chore = choreThing(first);
	const expense = expenseThing(first);
	return (
		groceryThing(first) ??
		(chore !== 'gloves' && chore !== 'tote' ? chore : undefined) ??
		(expense !== 'receipt' ? expense : postThing(first))
	);
}
