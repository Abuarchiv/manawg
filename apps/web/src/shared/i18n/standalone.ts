import type { Locale } from './locale';
import type { Catalog } from './messages/catalog';
import de from './messages/de/standalone';
import en from './messages/en/standalone';
import es from './messages/es/standalone';
import fr from './messages/fr/standalone';
import it from './messages/it/standalone';
import nl from './messages/nl/standalone';
import pl from './messages/pl/standalone';
import pt from './messages/pt/standalone';
import tr from './messages/tr/standalone';

/** The small per-language files that client code may read directly, without the catalogs. */
export const STANDALONE: Record<Locale, Catalog<typeof de>> = {
	de,
	en,
	es,
	fr,
	it,
	nl,
	pl,
	pt,
	tr,
};
