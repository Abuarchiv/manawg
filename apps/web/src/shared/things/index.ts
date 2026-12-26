import { foldText } from '../i18n/lexicon/fold';
import { LEXICONS } from '../i18n/lexicon/index';
import { OWN_WORDS, type OwnWords } from '../i18n/lexicon/own-words';
import type { Lexicon } from '../i18n/lexicon/types';
import { LOCALES, type Locale } from '../i18n/locale';
import { CHORE_RULES, EVENT_RULES, EXPENSE_RULES, GROCERY_RULES } from './rules';
import { SIZES } from './sizes';

/**
 * Photos of everyday objects stand for chores, groceries and expenses instead of icons. People
 * type free text in German, English or Spanish, so the object is found by keyword: `rules.ts` holds
 * the order, each language's lexicon the words. A word that is only wrong inside another one gets a
 * boundary ("Beeren" is not beer).
 *
 * The photos are `public/things/<name>.webp` and, for large pictures, `public/things/large/<name>.avif`;
 * their sources are in `public/things/CREDITS.md`.
 */
export type Thing = keyof typeof SIZES;
type Rule = readonly [
	thing: Thing,
	patterns: Record<Locale, RegExp | null>,
	own: Partial<Record<Locale, RegExp>>,
];

const compile = <Id extends string>(
	rules: readonly (readonly [Id, Thing])[],
	words: (lexicon: Lexicon) => Record<Id, RegExp | null>,
	own: (words: OwnWords) => Partial<Record<Id, RegExp>> | undefined,
): readonly Rule[] =>
	rules.map(([id, thing]) => [
		thing,
		Object.fromEntries(LOCALES.map((locale) => [locale, words(LEXICONS[locale])[id]])) as Rule[1],
		Object.fromEntries(
			LOCALES.map((locale) => [locale, own(OWN_WORDS[locale] ?? {})?.[id]]),
		) as Rule[2],
	]);

const CHORES = compile(
	CHORE_RULES,
	(lexicon) => lexicon.things.chores,
	(words) => words.chores,
);
const GROCERIES = compile(
	GROCERY_RULES,
	(lexicon) => lexicon.things.groceries,
	(words) => words.groceries,
);
const EXPENSES = compile(
	EXPENSE_RULES,
	(lexicon) => lexicon.things.expenses,
	(words) => words.expenses,
);
const EVENTS = compile(
	EVENT_RULES,
	(lexicon) => lexicon.things.events,
	(words) => words.events,
);

/** Whether the match of `pattern` holds all of `match`. */
function covers(pattern: RegExp | null | undefined, text: string, match: RegExpExecArray): boolean {
	const own = pattern?.exec(text);
	return (
		!!own && own.index <= match.index && own.index + own[0].length >= match.index + match[0].length
	);
}

/**
 * The first rule that matches in any language wins, as flats write in more than one. The language
 * of the interface overrules it only where its word, shared or own, covers that match: the Spanish
 * "electricista" is no "electric", but the "butter" of "peanut butter" stays a part of it in a
 * German interface.
 */
function find(rules: readonly Rule[], text: string, ui: Locale): Thing | undefined {
	const words = foldText(text);
	for (const [thing, patterns, own] of rules) {
		if (patterns[ui]?.test(words) || own[ui]?.test(words)) return thing;
		for (const pattern of Object.values(patterns)) {
			const match = pattern?.exec(words);
			if (!match) continue;
			const covering = rules.find(
				([, patterns, own]) => covers(patterns[ui], words, match) || covers(own[ui], words, match),
			);
			return covering?.[0] ?? thing;
		}
	}
	return undefined;
}

export const choreThing = (title: string, ui: Locale): Thing =>
	find(CHORES, title, ui) ?? find(GROCERIES, title, ui) ?? 'gloves';
/** Undefined for groceries without a photo. */
export const groceryThing = (name: string, ui: Locale): Thing | undefined =>
	find(GROCERIES, name, ui);
export const expenseThing = (title: string, ui: Locale): Thing =>
	find(EXPENSES, title, ui) ?? find(GROCERIES, title, ui) ?? 'receipt';
/** Undefined for events without a photo. */
export const eventThing = (title: string, ui: Locale): Thing | undefined =>
	find(EVENTS, title, ui) ??
	find(EXPENSES, title, ui) ??
	find(CHORES, title, ui) ??
	find(GROCERIES, title, ui);

/**
 * The photo for a thing drawn at `box` pixels. A small file may have only 330 pixels, enough for 100 on
 * a phone with three pixels per point; anything bigger takes the large file with up to 1200.
 */
export const thingUrl = (thing: Thing, box = 0) =>
	box > 100 ? `/things/large/${thing}.avif` : `/things/${thing}.webp`;
export const thingRatio = (thing: Thing) => SIZES[thing][0] / SIZES[thing][1];

/** Width and height that make a flat pan and a tall bottle look equally big in a square of `box` pixels. */
export function fitThing(thing: Thing, box: number): { width: number; height: number } {
	const [width, height, covered] = SIZES[thing];
	const equalArea = Math.sqrt((0.46 * box * box) / (width * height * Math.max(covered, 0.45)));
	const equalLength = (box * 0.96) / Math.max(width, height);
	const scale = Math.min(Math.sqrt(equalArea * equalLength), equalLength);
	return { width: Math.round(width * scale), height: Math.round(height * scale) };
}
