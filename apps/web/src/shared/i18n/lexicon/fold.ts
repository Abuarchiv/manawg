/** Letters that NFD does not split into a base letter and a mark. */
const UNDECOMPOSED: Record<string, string> = { ł: 'l', ı: 'i', ø: 'o', æ: 'ae', œ: 'oe', ß: 'ss' };

/**
 * Lowercase without accents, for comparing words; "ß" and capital "ẞ" become "ss".
 * `language` is a subtag such as a `Locale`; it matters for Turkish, where "I" is the capital of
 * "ı".
 */
export function foldText(text: string, language?: string): string {
	const cased = language
		? text.toLocaleUpperCase(language).toLocaleLowerCase(language)
		: text.toUpperCase().toLowerCase();
	return cased
		.normalize('NFD')
		.replace(/\p{M}/gu, '')
		.replace(/[łıøæœß]/g, (letter) => UNDECOMPOSED[letter] ?? letter);
}

const WORD_CHARACTER = /[\p{L}\p{N}]$/u;

/**
 * Regex source matching any of the words as a whole word; needs the `u` flag. The words are taken
 * as written, so fold them and the text alike. An entry ending in punctuation ("st.", "von:") may
 * be followed by anything. An empty list matches nothing.
 */
export function wordPattern(words: readonly string[]): string {
	if (words.length === 0) return '(?!)';
	// One boundary check for a whole run of words: "\p{L}" is large, and repeating it behind every
	// word of nine lexicons makes V8 take seconds to compile a pattern.
	const runs: { bounded: boolean; words: string[] }[] = [];
	for (const word of [...words].sort((a, b) => b.length - a.length)) {
		const bounded = WORD_CHARACTER.test(word);
		const escaped = word.replace(/[$()*+.?[\\\]^{|}]/g, '\\$&');
		const run = runs.at(-1);
		if (run?.bounded === bounded) run.words.push(escaped);
		else runs.push({ bounded, words: [escaped] });
	}
	const alternatives = runs.map(({ bounded, words }) =>
		bounded ? `(?:${words.join('|')})(?![\\p{L}\\p{N}])` : words.join('|'),
	);
	return `(?<![\\p{L}\\p{N}])(?:${alternatives.join('|')})`;
}
