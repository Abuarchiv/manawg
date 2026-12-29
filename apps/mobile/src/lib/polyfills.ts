// Hermes ships neither Intl.PluralRules, which the plural forms in the message catalogs need, nor
// Intl.ListFormat, which joins names ("Mina, Leo and Aylin"). Each language of the register needs
// its data, or the polyfill falls back to another language; polyfills.test.ts checks the list.
// Plural rules are asked by the register code, list formats by the Intl tag (en-GB, pt-PT).
import '@formatjs/intl-listformat/polyfill.js';
import '@formatjs/intl-listformat/locale-data/de.js';
import '@formatjs/intl-listformat/locale-data/en-GB.js';
import '@formatjs/intl-listformat/locale-data/es.js';
import '@formatjs/intl-listformat/locale-data/fr.js';
import '@formatjs/intl-listformat/locale-data/it.js';
import '@formatjs/intl-listformat/locale-data/nl.js';
import '@formatjs/intl-listformat/locale-data/pl.js';
import '@formatjs/intl-listformat/locale-data/pt-PT.js';
import '@formatjs/intl-listformat/locale-data/tr.js';
import '@formatjs/intl-pluralrules/polyfill.js';
import '@formatjs/intl-pluralrules/locale-data/de.js';
import '@formatjs/intl-pluralrules/locale-data/en.js';
import '@formatjs/intl-pluralrules/locale-data/es.js';
import '@formatjs/intl-pluralrules/locale-data/fr.js';
import '@formatjs/intl-pluralrules/locale-data/it.js';
import '@formatjs/intl-pluralrules/locale-data/nl.js';
import '@formatjs/intl-pluralrules/locale-data/pl.js';
import '@formatjs/intl-pluralrules/locale-data/pt.js';
import '@formatjs/intl-pluralrules/locale-data/tr.js';

// Hermes leaves the named groups out of `matchAll`; `exec` has them. The hour in the title of an
// event came out as NaN.
if (!'a'.matchAll(/(?<letter>a)/g).next().value?.groups) {
	String.prototype.matchAll = function* (pattern: RegExp): Generator<RegExpExecArray, undefined> {
		const own = new RegExp(pattern.source, pattern.flags);
		own.lastIndex = pattern.lastIndex;
		let match = own.exec(this.valueOf());
		while (match) {
			if (!match[0]) own.lastIndex++;
			yield match;
			match = own.global ? own.exec(this.valueOf()) : null;
		}
		return undefined;
	};
}
