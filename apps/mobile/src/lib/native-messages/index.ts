import type { Locale } from '@/shared/i18n/locale';
import de, { type NativeMessages } from './de';
import en from './en';
import es from './es';
import fr from './fr';
import it from './it';
import nl from './nl';
import pl from './pl';
import pt from './pt';
import tr from './tr';

/** One set per language of the register; a language missing here fails the type check. */
export default { de, en, es, fr, it, nl, pl, pt, tr } satisfies Record<Locale, NativeMessages>;
