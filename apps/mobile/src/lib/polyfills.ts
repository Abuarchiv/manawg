// Hermes ships neither Intl.PluralRules, which the plural forms in the message catalogs need, nor
// Intl.ListFormat, which joins names ("Mina, Leo and Aylin").
import '@formatjs/intl-listformat/polyfill.js';
import '@formatjs/intl-listformat/locale-data/de.js';
import '@formatjs/intl-listformat/locale-data/en.js';
import '@formatjs/intl-listformat/locale-data/es.js';
import '@formatjs/intl-pluralrules/polyfill.js';
import '@formatjs/intl-pluralrules/locale-data/de.js';
import '@formatjs/intl-pluralrules/locale-data/en.js';
import '@formatjs/intl-pluralrules/locale-data/es.js';
