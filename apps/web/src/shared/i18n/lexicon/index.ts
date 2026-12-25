import { LOCALES, type Locale } from '../locale';
import de from './de';
import en from './en';
import es from './es';
import type { Lexicon } from './types';

export const LEXICONS = { de, en, es } satisfies Record<Locale, Lexicon>;

/** Flats write in more than one language: every lexicon, the one of the interface first. */
export function lexiconOrder(ui: Locale): readonly Lexicon[] {
	return [ui, ...LOCALES.filter((locale) => locale !== ui)].map((locale) => LEXICONS[locale]);
}
