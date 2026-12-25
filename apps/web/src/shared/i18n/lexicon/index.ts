import { LOCALES, type Locale } from '../locale';
import de from './de';
import en from './en';
import es from './es';
import fr from './fr';
import it from './it';
import nl from './nl';
import pl from './pl';
import pt from './pt';
import tr from './tr';
import type { Lexicon } from './types';

export const LEXICONS = { de, en, es, fr, it, nl, pl, pt, tr } satisfies Record<Locale, Lexicon>;

/** Flats write in more than one language: every lexicon, the one of the interface first. */
export function lexiconOrder(ui: Locale): readonly Lexicon[] {
	return [ui, ...LOCALES.filter((locale) => locale !== ui)].map((locale) => LEXICONS[locale]);
}
