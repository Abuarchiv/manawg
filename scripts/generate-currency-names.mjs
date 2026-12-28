// Writes the names of all currencies a flat can use into apps/mobile/src/lib/currency-names.json,
// per language and in the order of the names: Hermes, the engine of the native app, has no
// Intl.DisplayNames. The web app asks the browser instead.
// Run: node scripts/generate-currency-names.mjs
import { writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { SUPPORTED_CURRENCIES } from '../apps/web/src/core/validators/currencies.ts';
import { intlTag, LOCALES } from '../apps/web/src/shared/i18n/locale.ts';

const names = Object.fromEntries(
	LOCALES.map((locale) => {
		const display = new Intl.DisplayNames(intlTag(locale), { type: 'currency' });
		const { compare } = new Intl.Collator(intlTag(locale));
		const entries = SUPPORTED_CURRENCIES.map((code) => [code, display.of(code) ?? code]);
		return [locale, Object.fromEntries(entries.sort((a, b) => compare(a[1], b[1])))];
	}),
);
await writeFile(
	resolve(import.meta.dirname, '../apps/mobile/src/lib/currency-names.json'),
	`${JSON.stringify(names, null, '\t')}\n`,
);
