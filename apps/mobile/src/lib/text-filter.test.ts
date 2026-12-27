import assert from 'node:assert/strict';
import test from 'node:test';
import { hasBlockedText, hasBlockedWord } from '~/lib/text-filter';

test('an insult is found in every language, whatever its case', () => {
	for (const text of [
		'Du Arschloch!',
		'what a CUNT',
		'eres un cabrón',
		'espèce de fils de pute',
		'sei uno stronzo.',
		'stomme klootzak',
		'ty KURWA',
		'és um cabrão',
		'PİÇ kurusu',
	]) {
		assert.equal(hasBlockedWord(text), true, text);
	}
});

test('harmless words pass, also those that contain an insult', () => {
	for (const text of [
		'Scunthorpe',
		'Spaghetti alla puttanesca',
		'Pute und Putenbrust',
		'Schuhwichse',
		'Computer, Reputation',
		'finocchio',
		'een fiets huren',
		'Kike',
		'Hurentaler Käse',
		'pic',
		'hijo de Ana',
	]) {
		assert.equal(hasBlockedWord(text), false, text);
	}
});

test('a request is searched at any depth, but not in the old value of a rename', () => {
	assert.equal(hasBlockedText({ options: ['Ja', { label: 'Wichser' }] }), true);
	assert.equal(hasBlockedText({ name: 'Mina', expectedName: 'Wichser' }), false);
	assert.equal(hasBlockedText({ amountCents: 100, assignedMemberId: null }), false);
});
