import assert from 'node:assert/strict';
import { test } from 'node:test';
import MESSAGES from '@/shared/i18n/messages';
import { nextEmptyField, passwordIn, withoutEmptyFields } from './flat-info';

const TEMPLATES = ['WLAN\nName: \nPasswort: ', 'Zählerstände\nStrom: \nGas: '];

test('fields nobody filled in are left out', () => {
	assert.equal(
		withoutEmptyFields('WLAN\nName: Birkenweg\nPasswort: ', TEMPLATES),
		'WLAN\nName: Birkenweg',
	);
});

test('an untouched template is no text', () => {
	for (const template of TEMPLATES) assert.equal(withoutEmptyFields(template, TEMPLATES), '');
});

test('a post written by hand stays as it is, also when it is only a title or a list', () => {
	for (const text of [
		'WLAN',
		'Einkauf:\nMilch\n\nBrot',
		'Name: Ben',
		'Laden\nGas:\n2 Flaschen',
		'Gas:',
	]) {
		assert.equal(withoutEmptyFields(` ${text}\n`, TEMPLATES), text);
	}
});

test('the return key leads to the next field only while that is empty', () => {
	const text = 'WLAN\nName: Hof\nPasswort: ';
	assert.equal(nextEmptyField(text, 'WLAN\nName: Hof'.length), text.length);
	assert.equal(nextEmptyField(text, 'WLAN\nName: H'.length), null);
	assert.equal(nextEmptyField(`${text}geheim`, 'WLAN\nName: Hof'.length), null);
	assert.equal(nextEmptyField(text, text.length), null);
});

test('the password of a Wi-Fi post is found in every language of the template', () => {
	for (const [locale, { pinboard }] of Object.entries(MESSAGES)) {
		const { text } = pinboard.info.wifi;
		assert.equal(passwordIn(`${text}Kü che: 7`), 'Kü che: 7', locale);
		assert.equal(passwordIn(text), null, locale);
	}
	assert.equal(passwordIn('Das Passwort hat sich geändert'), null);
});
