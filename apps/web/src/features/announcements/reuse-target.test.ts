import assert from 'node:assert/strict';
import { test } from 'node:test';
import { guessReuseTarget, isList, isShoppingList } from './reuse-target';

// A Friday.
const NOW = new Date(2026, 11, 25, 10, 0);

test('guesses where a text is most likely to go', () => {
	for (const [text, target] of [
		['Klopapier gekauft, 4,50 €', 'expense'],
		['Pizza 12,50 euro am Samstag', 'expense'],
		['Putzen am Samstag um 11 Uhr', 'calendar'],
		['Besuch kommt am Sonntag', 'calendar'],
		['dinner tomorrow 7pm', 'calendar'],
		['Milch, Brot, Eier', 'shopping'],
		['- Milch\n- Spülmittel', 'shopping'],
		['Alles klar, ich bringe Hafermilch mit.', null],
		['Wer hat Milch, Brot, Eier?', null],
		['Ja, ok, bis dann', null],
		['Heute war es schön', null],
		['1,5 L Milch', null],
		['Danke!', null],
	] as const) {
		assert.equal(guessReuseTarget(text, NOW, 'de'), target, text);
	}
});

test('two entries are a list, also of other things; two groceries suggest the shopping list', () => {
	assert.equal(isList('Spülmittel\nBatterien\nMüllbeutel'), true);
	assert.equal(isList('Milch morgen'), false);
	// A price is no entry, in digits or with a currency word of any language.
	for (const text of ['Klopapier gekauft, 4,50 €', 'Klopapier gekauft, 4,50 Euro', 'Pizza, 12€']) {
		assert.equal(isList(text), false, text);
	}
	assert.equal(isList('Wer hat Milch, Brot?'), false);
	assert.equal(isShoppingList('2 Milch\nBrot', 'de'), true);
	assert.equal(isShoppingList('Vermieter anrufen\nZähler ablesen', 'de'), false);
	// The length does not matter: the list does not travel in the address.
	assert.equal(isList('Milch, Brot\n'.repeat(100)), true);
});
