import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { SUPPORTED_CURRENCIES } from '@/core/validators/currencies';
import { LOCALES } from '@/shared/i18n/locale';

// After a new currency or language: node scripts/generate-currency-names.mjs
test('every currency has a name in every language', () => {
	const names = JSON.parse(readFileSync(new URL('./currency-names.json', import.meta.url), 'utf8'));
	for (const locale of LOCALES)
		assert.deepEqual(Object.keys(names[locale] ?? {}).sort(), [...SUPPORTED_CURRENCIES].sort());
});
