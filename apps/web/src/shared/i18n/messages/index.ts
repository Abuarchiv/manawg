import de from './de';
import en from './en';
import es from './es';
import fr from './fr';
import it from './it';
import nl from './nl';
import pl from './pl';
import pt from './pt';
import tr from './tr';

// `satisfies Catalog<typeof de>` already guarantees the same keys; next-intl types all
// locales by the German literals, so the other languages are viewed through that type.
export default {
	de,
	en: en as typeof de,
	es: es as typeof de,
	fr: fr as typeof de,
	it: it as typeof de,
	nl: nl as typeof de,
	pl: pl as typeof de,
	pt: pt as typeof de,
	tr: tr as typeof de,
} as const;
