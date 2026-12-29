import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { intlTag, LOCALES } from '@/shared/i18n/locale';

const source = readFileSync(new URL('./polyfills.ts', import.meta.url), 'utf8');
const loaded = (pkg: string) =>
	new Set(
		[...source.matchAll(new RegExp(`@formatjs/${pkg}/locale-data/([\\w-]+)\\.js`, 'g'))].map(
			(m) => m[1],
		),
	);
const ships = (pkg: string, tag: string) =>
	existsSync(new URL(`../../node_modules/@formatjs/${pkg}/locale-data/${tag}.js`, import.meta.url));

// Without its data a polyfill falls back to another language: Polish plurals came out German.
test('the polyfills load the data of every language of the register', () => {
	const plurals = loaded('intl-pluralrules');
	const lists = loaded('intl-listformat');
	for (const locale of LOCALES) {
		// use-intl asks with the register code, listFormat with the Intl tag.
		assert.ok(plurals.has(locale), `intl-pluralrules ${locale}`);
		const tag = intlTag(locale);
		assert.ok(lists.has(ships('intl-listformat', tag) ? tag : locale), `intl-listformat ${tag}`);
	}
});

// Hermes has no Intl.RelativeTimeFormat and no named groups in matchAll: the form crashed.
test('the title of an event is read without what Hermes lacks', async () => {
	const native = String.prototype.matchAll;
	String.prototype.matchAll = function* (pattern: RegExp): Generator<RegExpExecArray, undefined> {
		for (const match of native.call(this, pattern))
			yield Object.assign(match, { groups: undefined });
		return undefined;
	};
	Reflect.deleteProperty(Intl, 'RelativeTimeFormat');
	await import('~/lib/polyfills');
	const { parseWhen } = await import('@/shared/lib/parse-when');
	const when = parseWhen('Kino in 3 Tagen um 20 Uhr', new Date(2026, 11, 29, 12), 'de');
	assert.deepEqual([when?.day, when?.time], ['2027-01-01', '20:00']);
});
