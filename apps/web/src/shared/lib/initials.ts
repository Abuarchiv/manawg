const graphemes = new Intl.Segmenter(undefined, { granularity: 'grapheme' });

/** First `count` user-perceived characters; `slice`/`[0]` would cut emoji surrogate pairs in half. */
function head(text: string, count: number): string {
	const out: string[] = [];
	for (const { segment } of graphemes.segment(text)) {
		if (out.length === count) break;
		out.push(segment);
	}
	return out.join('');
}

export function initials(name: string, letters: 1 | 2 = 2): string {
	// Split on whitespace AND hyphens so "Maximilian-Christopher von Hohenzollern-Sigmaringen"
	// yields "MS" (first+last word) consistently with hyphenated names.
	const parts = name
		.trim()
		.split(/[\s-]+/)
		.filter(Boolean);
	if (parts.length === 0) return '?';
	const first = parts[0] ?? '';
	const capital = head(first, 1).toLocaleUpperCase('de-DE');
	if (letters === 1) return capital;
	// One name keeps its own look, "Le" for Lea; two names give two capitals.
	if (parts.length === 1) return capital + head(first, 2).slice(head(first, 1).length);
	const last = parts[parts.length - 1] ?? first;
	return capital + head(last, 1).toLocaleUpperCase('de-DE');
}
