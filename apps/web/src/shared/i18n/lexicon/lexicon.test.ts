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

test('an empty word list matches nothing', () => {
	assert.ok(!new RegExp(wordPattern([]), 'u').test('anything'));
});

test('prefers the longest listed word and lets a colon end one', () => {
	const pattern = new RegExp(wordPattern(['day', 'day after', 'von:']), 'u');
	assert.equal(pattern.exec('the day after')?.[0], 'day after');
	assert.ok(pattern.test('von:anna'));
});

test('searches the interface language first, then every other one', () => {
	assert.deepEqual(lexiconOrder('es'), [LEXICONS.es, LEXICONS.de, LEXICONS.en]);
});
