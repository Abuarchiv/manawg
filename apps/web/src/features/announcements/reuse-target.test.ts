import assert from 'node:assert/strict';
import { test } from 'node:test';
import { guessReuseTarget, isShoppingList } from './reuse-target';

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

test('a list needs two groceries and has to fit into the address of the shopping page', () => {
	assert.equal(isShoppingList('2 Milch\nBrot', 'de'), true);
	assert.equal(isShoppingList('Milch morgen', 'de'), false);
	assert.equal(isShoppingList('Milch, Brot\n'.repeat(100), 'de'), false);
});
