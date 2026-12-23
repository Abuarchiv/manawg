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

export type StoryGround = 'cloth' | 'chore' | 'expense' | 'note';

/** A chore or expense is named in a few words; anything longer is the text of a note. */
const NOTE_MIN = 40;

/**
 * The picture for a story. The message carries only its text, so the kind is read off the things
 * the text names; without a clear one it becomes a plain note.
 */
export function storyPicture(subject: string): { ground: StoryGround; thing: Thing | undefined } {
	const first = subject.split(', ')[0] ?? subject;
	if (first.length >= NOTE_MIN) return { ground: 'note', thing: postThing(subject) };
	const grocery = groceryThing(first);
	if (grocery) return { ground: 'cloth', thing: grocery };
	const chore = choreThing(first);
	if (chore !== 'gloves' && chore !== 'tote') return { ground: 'chore', thing: chore };
	const expense = expenseThing(first);
	if (expense !== 'receipt') return { ground: 'expense', thing: expense };
	return { ground: 'note', thing: postThing(first) };
}
