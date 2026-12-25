import { LOCALES, type Locale } from '../locale';
import de from './de';
import en from './en';
import es from './es';
import { foldText } from './fold';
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

/** False where the accents of a word, as written, tell it apart from every entry it folds to. */
export function spelledAs(written: string, ui: Locale): boolean {
	const lower = written.normalize('NFC').toLowerCase();
	const folded = foldText(lower);
	return lexiconOrder(ui).every(
		({ spelling }, index) =>
			!(lower !== folded && spelling?.unaccented?.includes(folded)) &&
			(index === 0 ||
				(spelling?.accented ?? []).every((word) => foldText(word) !== folded || word === lower)),
	);
}
