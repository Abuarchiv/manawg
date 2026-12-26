import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { selectLocale } from '../../../supabase/templates/render.mjs';
import { generatedFiles, goLocaleChain } from '../scripts/i18n-generate.mjs';

test('the generated files match the catalogs (else run `pnpm --dir apps/web i18n:generate`)', async () => {
	const files = await generatedFiles();
	assert.ok(files.length > 0);
	for (const { path, content } of files) {
		assert.equal(readFileSync(path, 'utf8'), content, path);
	}
});

test('a locale chain tests every other language and falls back to the default', () => {
	assert.equal(
		goLocaleChain({ de: 'D', en: 'E', es: 'S' }),
		'{{ if eq .Data.locale "en" }}E{{ else if eq .Data.locale "es" }}S{{ else }}D{{ end }}',
	);
});

test('selectLocale picks the branch of every language from a longer chain', () => {
	const chain =
		'a {{ if eq .Data.locale "en" }}E{{ else if eq .Data.locale "es" }}S{{ else if eq .Data.locale "fr" }}F{{ else }}D{{ end }} z';
	for (const [locale, expected] of [
		['en', 'E'],
		['es', 'S'],
		['fr', 'F'],
		['de', 'D'],
	] as const) {
		assert.equal(selectLocale(chain, locale), `a ${expected} z`);
	}
});
