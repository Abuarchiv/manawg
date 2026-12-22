import type { Scheme } from '~/lib/theme';

type Tint = { background: string; border: string; text: string };

/** `memberTint` of the web app, precomputed: React Native has neither oklch() nor color-mix(). */
const TINTS: Record<Scheme, Tint[]> = {
	light: [
		{ background: '#f7d9d6', border: '#f0c0bb', text: '#773c38' },
		{ background: '#f2dccb', border: '#e9c5a9', text: '#714319' },
		{ background: '#e8e1c8', border: '#d8cda4', text: '#5e4f09' },
		{ background: '#d4e7d4', border: '#b7d7b7', text: '#2f5c32' },
		{ background: '#c9e9e6', border: '#a3d9d5', text: '#005e5a' },
		{ background: '#cee5f5', border: '#add3ef', text: '#1a5579' },
		{ background: '#dedef7', border: '#c9c9f1', text: '#4b487c' },
		{ background: '#eed9ec', border: '#e3c0df', text: '#693e66' },
	],
	dark: [
		{ background: '#321d1b', border: '#502b28', text: '#e49e98' },
		{ background: '#302013', border: '#4c2f17', text: '#dba77c' },
		{ background: '#292410', border: '#403610', text: '#c4b374' },
		{ background: '#19281a', border: '#233e24', text: '#92c292' },
		{ background: '#0d2927', border: '#04403d', text: '#6fc4bf' },
		{ background: '#142632', border: '#183a51', text: '#81bbe3' },
		{ background: '#222133', border: '#343252', text: '#adace7' },
		{ background: '#2d1e2c', border: '#472c44', text: '#d2a0cd' },
	],
};

/** Same hash as `MemberAvatar.tsx`, so a person has one colour in the browser and in the app. */
function hashCode(text: string): number {
	let hash = 0;
	for (let i = 0; i < text.length; i++) {
		hash = (hash << 5) - hash + text.charCodeAt(i);
		hash |= 0;
	}
	return Math.abs(hash);
}

export function memberTint(name: string, scheme: Scheme): Tint {
	const tints = TINTS[scheme];
	return tints[hashCode(name.trim().toLocaleLowerCase('de-DE')) % tints.length] as Tint;
}

/** First letters of the first and last word. Hermes has no `Intl.Segmenter`, so by code point. */
export function initials(name: string): string {
	const words = name
		.trim()
		.split(/[\s-]+/)
		.filter(Boolean);
	const first = Array.from(words[0] ?? '?');
	const last = words.length > 1 ? Array.from(words[words.length - 1] ?? '') : [];
	const letters = last.length > 0 ? [first[0], last[0]] : first.slice(0, 2);
	return letters.join('').toLocaleUpperCase('de-DE');
}
