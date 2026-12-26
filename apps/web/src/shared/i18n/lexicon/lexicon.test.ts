import assert from 'node:assert/strict';
import test from 'node:test';
import { foldText, wordPattern } from './fold';
import { LEXICONS, lexiconOrder } from './index';

test('folds case and accents, including the letters NFD leaves alone', () => {
	assert.equal(foldText('İNDİR', 'tr'), 'indir');
	assert.equal(foldText('İNDİR'), 'indir');
	assert.equal(foldText('Işıl'), 'isil');
	assert.equal(foldText('Bąk'), 'bak');
	assert.equal(foldText('Łódź'), 'lodz');
	assert.equal(foldText('Straße'), 'strasse');
	assert.equal(foldText('STRAẞE'), 'strasse');
	assert.equal(foldText('Smørrebrød Æble Œuf'), 'smorrebrod aeble oeuf');
});

test('matches listed words only as whole words', () => {
	const pattern = new RegExp(wordPattern(['pkg', 'st.']), 'u');
	assert.equal(pattern.exec('2 st. butter')?.[0], 'st.');
	assert.ok(pattern.test('3 pkg nudeln'));
	assert.ok(!pattern.test('stadt'));
	assert.ok(!pattern.test('pkgs'));
	assert.ok(!pattern.test('1st. floor'));
});

// V8 needs seconds to compile a pattern that repeats "\p{L}" behind every word of nine lexicons.
test('checks the word boundary once for a whole run of words', () => {
	const source = wordPattern(['abend', 'ab', 'um']);
	assert.equal(source.split('(?!').length - 1, 1);
	const pattern = new RegExp(source, 'u');
	assert.equal(pattern.exec('ab 8')?.[0], 'ab');
	assert.ok(!pattern.test('abends'));
});

test('an empty word list matches nothing', () => {
	assert.ok(!new RegExp(wordPattern([]), 'u').test('anything'));
});

test('prefers the longest listed word and lets a colon end one', () => {
	const pattern = new RegExp(wordPattern(['day', 'day after', 'von:']), 'u');
	assert.equal(pattern.exec('the day after')?.[0], 'day after');
	assert.ok(pattern.test('von:anna'));
});

test('searches the interface language first, then every other one', () => {
	const order = lexiconOrder('es');
	assert.equal(order[0], LEXICONS.es);
	assert.deepEqual(new Set(order), new Set(Object.values(LEXICONS)));
	assert.equal(order.length, Object.keys(LEXICONS).length);
});

test('no shopping word is a connector in one language and ends the contents in another', () => {
	const words = (kind: 'connectors' | 'noContents') =>
		new Set(
			Object.values(LEXICONS).flatMap((lexicon) =>
				lexicon.shopping[kind].map((word) => foldText(word)),
			),
		);
	const noContents = words('noContents');
	assert.deepEqual(
		[...words('connectors')].filter((word) => noContents.has(word)),
		[],
	);
});
