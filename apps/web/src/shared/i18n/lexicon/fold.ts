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
	const alternatives = [...words]
		.sort((a, b) => b.length - a.length)
		.map((word) => {
			const escaped = word.replace(/[$()*+.?[\\\]^{|}]/g, '\\$&');
			return WORD_CHARACTER.test(word) ? `${escaped}(?![\\p{L}\\p{N}])` : escaped;
		});
	return `(?<![\\p{L}\\p{N}])(?:${alternatives.join('|')})`;
}
