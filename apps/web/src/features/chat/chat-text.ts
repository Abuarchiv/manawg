export interface MentionTrigger {
	query: string;
	startIndex: number;
}

/** The mention being typed at the cursor; a lone "@" counts and asks for everyone. */
export function detectMention(value: string, cursor: number): MentionTrigger | null {
	const upTo = value.slice(0, cursor);
	// Unicode letters like the mention check on send, otherwise the picker stops at "René" after the é.
	const match = /(?:^|\s)@([\p{L}\p{N}_-]{0,40})$/u.exec(upTo);
	if (!match) return null;
	const start = upTo.length - (match[1]?.length ?? 0) - 1;
	return { query: match[1] ?? '', startIndex: start };
}

function escapeRegExp(value: string): string {
	return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export interface MentionSegment {
	text: string;
	/** Name of the mentioned member, set for "@Name" segments only. */
	mention?: string;
}

export interface MentionMatch {
	index: number;
	text: string;
	name: string;
}

/**
 * Finds "@Name" mentions of the given member names. Longest name first, matched ranges are
 * consumed, so "@Anna Lena" never also counts as "@Anna". The "@" must follow the start or a
 * non-word character ("info@anna.de" is no mention). No lookbehind: Safari < 16.4 rejects it.
 */
export function findMentions(body: string, names: readonly string[]): MentionMatch[] {
	const sorted = [...new Set(names.filter(Boolean))].sort((a, b) => b.length - a.length);
	if (sorted.length === 0 || !body.includes('@')) return [];
	// The trailing lookahead is Unicode-aware: a plain `\b` fails after "René".
	const pattern = new RegExp(
		`(^|[^\\p{L}\\p{N}_])@(${sorted.map(escapeRegExp).join('|')})(?![\\p{L}\\p{N}_-])`,
		'gu',
	);
	return [...body.matchAll(pattern)].map((match) => {
		const lead = match[1]?.length ?? 0;
		return { index: match.index + lead, text: match[0].slice(lead), name: match[2] ?? '' };
	});
}

/** Splits a message body into plain text and "@Name" segments for the given member names. */
export function splitMentions(body: string, names: readonly string[]): MentionSegment[] {
	const segments: MentionSegment[] = [];
	let last = 0;
	for (const match of findMentions(body, names)) {
		if (match.index > last) segments.push({ text: body.slice(last, match.index) });
		segments.push({ text: match.text, mention: match.name });
		last = match.index + match.text.length;
	}
	if (last < body.length) segments.push({ text: body.slice(last) });
	return segments.length > 0 ? segments : [{ text: body }];
}

const OPENING_BRACKET: Record<string, string> = { ')': '(', ']': '[', '}': '{' };

const count = (text: string, char: string) => text.split(char).length - 1;

/** Drops trailing sentence punctuation; a closing bracket stays when the link opened it ("…/Berlin_(Stadt)"). */
function trimLinkEnd(raw: string): string {
	let link = raw;
	for (;;) {
		const last = link.at(-1) ?? '';
		const opening = OPENING_BRACKET[last];
		const strayBracket = opening !== undefined && count(link, opening) < count(link, last);
		if (!/^[.,;:!?]$/u.test(last) && !strayBracket) return link;
		link = link.slice(0, -1);
	}
}

/** Distinct http(s) links in a message, without trailing sentence punctuation. */
export function extractLinks(body: string, max = 3): string[] {
	const links = new Set<string>();
	for (const match of body.matchAll(/https?:\/\/[^\s<>"']+/giu)) {
		const candidate = trimLinkEnd(match[0]);
		try {
			const url = new URL(candidate);
			if (url.protocol === 'http:' || url.protocol === 'https:') links.add(url.href);
		} catch {
			// Not a valid URL: skip it.
		}
		if (links.size >= max) break;
	}
	return [...links];
}

export type TextPart = MentionSegment & { href?: string };

/** Splits a body into plain text, "@Name" mentions and links; every character stays, once. */
export function splitBody(body: string, names: readonly string[]): TextPart[] {
	// The capture group puts every link candidate at an odd index.
	return body.split(/(https?:\/\/[^\s<>"']+)/giu).flatMap((part, index): TextPart[] => {
		const href = index % 2 === 1 ? extractLinks(part)[0] : undefined;
		if (!href) return part ? splitMentions(part, names) : [];
		// Sentence punctuation that extractLinks leaves out stays plain text behind the link.
		let end = part.length;
		while (
			/[.,;:!?)\]}]/u.test(part.charAt(end - 1)) &&
			extractLinks(part.slice(0, end - 1))[0] === href
		)
			end--;
		const rest = part.slice(end);
		return [{ text: part.slice(0, end), href }, ...(rest ? [{ text: rest }] : [])];
	});
}
