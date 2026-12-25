const CLOCK = String.raw`\d{1,2}(?:[:.]\d{2})?`;
const TIME = new RegExp(
	String.raw`((?:\b(?:zwischen|von|bis|ab|um|between|from|until|at|entre|de|a las)\s+)?\b${CLOCK}(?:\s*(?:–|-|und|bis|and|to|y|a)\s*${CLOCK})?\s*(?:Uhr|[ap]m|h)\b)`,
	'i',
);

/** Cuts a text at its times of day; the odd parts are the times. */
export function splitTimes(text: string): string[] {
	const [before = '', time, ...after] = text.split(TIME);
	// One mark is enough: more of them would only be colour.
	return time === undefined ? [text] : [before, time, after.join('')];
}
