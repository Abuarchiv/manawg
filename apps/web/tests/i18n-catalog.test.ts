import assert from 'node:assert/strict';
import test from 'node:test';
import { type MessageFormatElement, parse, TYPE } from '@formatjs/icu-messageformat-parser';
import { createTranslator } from 'use-intl/core';

const { default: messages } = await import('@/shared/i18n/messages');
const { STANDALONE } = await import('@/shared/i18n/standalone');
const { DEFAULT_LOCALE, LOCALES } = await import('@/shared/i18n/locale');
type Locale = (typeof LOCALES)[number];

type Tree = { [key: string]: string | Tree };
type Translate = (key: string, values?: Record<string, number>) => string;

const TIME_ZONE = 'Europe/Berlin';
const ENGLISH_GERMAN_EXEMPT = /^meta\.brand\./;

function flatten(tree: Tree, prefix = ''): Map<string, string> {
	const out = new Map<string, string>();
	for (const [key, value] of Object.entries(tree)) {
		const path = prefix ? `${prefix}.${key}` : key;
		if (typeof value === 'string') out.set(path, value);
		else for (const [inner, text] of flatten(value, path)) out.set(inner, text);
	}
	return out;
}

function collectArguments(elements: MessageFormatElement[], names: Set<string>): void {
	for (const element of elements) {
		if (element.type === TYPE.literal || element.type === TYPE.pound) continue;
		if (element.type === TYPE.tag) {
			collectArguments(element.children, names);
			continue;
		}
		names.add(element.value);
		if (element.type === TYPE.select || element.type === TYPE.plural) {
			for (const option of Object.values(element.options)) collectArguments(option.value, names);
		}
	}
}

/** Names of the ICU arguments in a message, from its AST; throws on malformed ICU. */
function argumentNames(message: string): string[] {
	const names = new Set<string>();
	collectArguments(parse(message), names);
	return [...names].sort();
}

const catalogs = new Map(LOCALES.map((locale) => [locale, flatten(messages[locale] as Tree)]));
const catalogOf = (locale: Locale) => catalogs.get(locale) as Map<string, string>;
const de = catalogOf(DEFAULT_LOCALE);
const en = catalogOf('en');

function translator(locale: Locale, source: object = messages[locale]): Translate {
	return createTranslator({
		locale,
		messages: source,
		timeZone: TIME_ZONE,
		onError: (error) => {
			throw error;
		},
	}) as unknown as Translate;
}

test('all catalogs hold the same keys', () => {
	assert.ok(de.size > 0);
	for (const [locale, catalog] of catalogs) {
		assert.deepEqual([...catalog.keys()].sort(), [...de.keys()].sort(), locale);
	}
});

test('all catalogs use the same ICU argument names per key', () => {
	for (const [locale, catalog] of catalogs) {
		for (const [key, text] of de) {
			assert.deepEqual(
				argumentNames(catalog.get(key) ?? ''),
				argumentNames(text),
				`${locale}:${key}`,
			);
		}
	}
});

test('no catalog value is empty', () => {
	for (const [locale, catalog] of catalogs) {
		for (const [key, text] of catalog) assert.notEqual(text.trim(), '', `${locale}:${key}`);
	}
});

test('every message renders with dummy arguments and leaves no brace behind', () => {
	for (const [locale, catalog] of catalogs) {
		const t = translator(locale);
		for (const [key, text] of catalog) {
			const values = Object.fromEntries(argumentNames(text).map((name) => [name, 1]));
			const rendered = t(key, values);
			assert.equal(typeof rendered, 'string', `${locale}:${key}`);
			assert.doesNotMatch(rendered, /[{}]/, `${locale}:${key} rendered ${rendered}`);
		}
	}
});

test('English values contain no sharp s or umlauts', () => {
	for (const [key, text] of en) {
		if (ENGLISH_GERMAN_EXEMPT.test(key)) continue;
		assert.doesNotMatch(text, /[äöüÄÖÜß]/, key);
	}
});

test('Spanish values contain no sharp s or umlauts', () => {
	for (const [key, text] of catalogOf('es')) {
		if (ENGLISH_GERMAN_EXEMPT.test(key)) continue;
		assert.doesNotMatch(text, /[äöüÄÖÜß]/, key);
	}
});

test('argument names come from the ICU tree, not from branch text', () => {
	assert.deepEqual(argumentNames('{gender, select, male {Er} other {Sie}}'), ['gender']);
	assert.deepEqual(argumentNames('{n, plural, one {# Tag} other {# Tage {name}}}'), ['n', 'name']);
	assert.throws(() => argumentNames('Hallo {name'));
});

test('the translator throws on malformed ICU and on missing arguments', () => {
	const t = translator('en', { broken: 'Hello {name', needsName: 'Hello {name}' });
	assert.throws(() => t('broken', { name: 1 }));
	assert.throws(() => t('needsName', { other: 1 }));
});

test('the account deletion dialog names accounts as the condition for deleting a flat', () => {
	const key = 'settings.accountDelete.dialogBody';
	assert.match(en.get(key) ?? '', /no other member has an account/);
	assert.match(de.get(key) ?? '', /kein anderes Mitglied ein Konto hat/);
});

test('provider-less copy is the same as the catalog wording', () => {
	for (const locale of LOCALES) {
		const { errorPage, time } = STANDALONE[locale];
		const catalog = messages[locale];
		for (const key of ['somethingWrong', 'tryAgain', 'toHome', 'report', 'reloadHint'] as const) {
			assert.equal(errorPage[key], catalog.shell.errorPage[key], `${locale}:${key}`);
		}
		assert.equal(time.unknownTime, catalog.common.time.unknown, locale);
		assert.equal(time.unknownDate, catalog.expenses.history.unknownDate, locale);
	}
});
