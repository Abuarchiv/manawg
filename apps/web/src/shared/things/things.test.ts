import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import test from 'node:test';
import { choreThing, eventThing, expenseThing, groceryThing, type Thing, thingUrl } from './index';
import { postThing } from './post-thing';
import { SIZES } from './sizes';

test('the more specific word wins', () => {
	assert.equal(groceryThing('Zahnpasta', 'de'), 'toothpaste');
	assert.equal(groceryThing('2 Pasta', 'de'), 'pasta');
	assert.equal(groceryThing('Hafermilch', 'de'), 'oatmilk');
	assert.equal(groceryThing('Schokomilch', 'de'), 'chocolate');
	assert.equal(groceryThing('Erdnussbutter', 'de'), 'peanutbutter');
	assert.equal(groceryThing('Beeren', 'de'), 'raspberries');
	assert.equal(groceryThing('Erdbeeren', 'de'), 'strawberry');
	assert.equal(groceryThing('Eistee', 'de'), 'icedtea');
	assert.equal(groceryThing('Knoblauch', 'de'), 'garlic');
	assert.equal(groceryThing('Popcorn', 'de'), 'popcorn');
	assert.equal(groceryThing('Backpulver', 'de'), undefined);
	assert.equal(groceryThing('Müllbeutel 35 l', 'de'), 'trashbag');
	assert.equal(groceryThing('Patatas fritas', 'de'), 'chips');
	assert.equal(choreThing('Flur saugen', 'de'), 'vacuum');
	assert.equal(choreThing('Staub wischen', 'de'), 'cloth');
	assert.equal(choreThing('Wasserkocher entkalken', 'de'), 'kettle');
	assert.equal(choreThing('Küche wischen', 'de'), 'mop');
	assert.equal(choreThing('Kühlschrank ausräumen', 'de'), 'fridge');
	assert.equal(choreThing('Take out the bins', 'de'), 'trashbag');
	assert.equal(choreThing('Gelbe Tonne rausstellen', 'de'), 'yellowbin');
	assert.equal(choreThing('Papiermüll', 'de'), 'bluebin');
	assert.equal(choreThing('Klopapier auffüllen', 'de'), 'toiletpaper');
	assert.equal(groceryThing('Küchenrolle', 'de'), 'kitchenroll');
	assert.equal(choreThing('Limpiar el baño', 'de'), 'spray');
	assert.equal(choreThing('Steuererklärung', 'de'), 'gloves');
	assert.equal(eventThing('Zwischen 10 und 14 Uhr', 'de'), undefined);
	assert.equal(eventThing('Heizungsableser', 'de'), 'radiator');
	assert.equal(eventThing('Spieleabend', 'de'), 'dice');
	assert.equal(eventThing('Yoga', 'de'), 'mat');
	assert.equal(expenseThing('Strom Dezember', 'de'), 'bulb');
	assert.equal(expenseThing('dm', 'de'), 'shampoo');
	assert.equal(expenseThing('Verlängerungskabel', 'de'), 'powerstrip');
	assert.equal(expenseThing('Kaffee und Kuchen', 'de'), 'cake');
	assert.equal(expenseThing('Getränke für die Party', 'de'), 'disco');
	assert.equal(expenseThing('Spülmittel und Schwämme', 'de'), 'dishsoap');
	assert.equal(expenseThing('Irgendwas', 'de'), 'receipt');
});

test('the interface language decides where it reads the whole word', () => {
	// English "electric" is only a part of the Spanish word for the electrician.
	assert.equal(expenseThing('Electricista', 'es'), 'wrench');
	assert.equal(expenseThing('Electricista', 'de'), 'bulb');
	assert.equal(postThing('Viene el electricista', 'es'), 'wrench');
});

test('a short word of the interface language does not beat a whole word of another', () => {
	assert.equal(groceryThing('peanut butter', 'de'), 'peanutbutter');
	assert.equal(groceryThing('pasta de dientes', 'en'), 'toothpaste');
	assert.equal(groceryThing('Zahnpasta', 'es'), 'toothpaste');
	assert.equal(expenseThing('regalo', 'de'), 'gift');
	assert.equal(groceryThing('2 bottles of water', 'de'), 'water');
});

test('a word that only starts like another thing gets no photo of it', () => {
	assert.equal(groceryThing('Apfelessig', 'de'), 'vinegar');
	assert.equal(groceryThing('Nudelsieb', 'de'), undefined);
	assert.equal(groceryThing('Butternut Kürbis', 'de'), undefined);
	assert.equal(groceryThing('Butternut squash', 'en'), undefined);
	assert.equal(groceryThing('Apfel', 'de'), 'apple');
	assert.equal(groceryThing('Nudeln', 'de'), 'pasta');
	assert.equal(groceryThing('Buttermilch', 'de'), 'milk');
});

test('vinegar is found at the start and at the end of a word, but not in "stressig"', () => {
	assert.equal(groceryThing('Essigessenz', 'de'), 'vinegar');
	assert.equal(groceryThing('Weißweinessig', 'de'), 'vinegar');
	assert.equal(postThing('Die Woche war echt stressig', 'de'), undefined);
});

test('a waste collection day stays a trash bag, the fee for it is a housing cost', () => {
	assert.equal(eventThing('Müllabfuhr', 'de'), 'trashbag');
	assert.equal(postThing('Müllabfuhr kommt Donnerstag', 'de'), 'trashbag');
	assert.equal(expenseThing('Müllgebühren', 'de'), 'keys');
	assert.equal(expenseThing('Müllabfuhrgebühren', 'de'), 'keys');
});

test('every object has a small and a large photo', () => {
	for (const name of Object.keys(SIZES) as Thing[])
		for (const url of [thingUrl(name, 100), thingUrl(name, 101)])
			assert.ok(
				existsSync(new URL(`../../../public${url}`, import.meta.url)),
				`missing photo: ${url}`,
			);
	assert.notEqual(thingUrl('keys', 100), thingUrl('keys', 101));
});

test('car insurance is a car expense, not a housing one', () => {
	for (const title of ['Kfz-Versicherung', 'Kfz Versicherung', 'Kfzversicherung']) {
		assert.equal(expenseThing(title, 'de'), 'car', title);
	}
	for (const title of ['Auto Versicherung', 'Auto-Versicherung', 'Autoversicherung']) {
		assert.equal(expenseThing(title, 'de'), 'car', title);
	}
	for (const title of ['Hausratversicherung', 'Haftpflichtversicherung', 'Versicherung']) {
		assert.equal(expenseThing(title, 'de'), 'keys', title);
	}
	assert.equal(expenseThing('Versicherungskarte', 'de'), 'receipt');
});

test('apple vinegar is vinegar, not an apple', () => {
	for (const name of ['Apfel-Essig', 'Apfel Essig']) {
		assert.equal(groceryThing(name, 'de'), 'vinegar', name);
	}
	assert.equal(groceryThing('apple cider vinegar', 'en'), 'vinegar');
	assert.equal(groceryThing('apple-cider vinegar', 'en'), 'vinegar');
	assert.equal(groceryThing('Apple vinegar', 'de'), 'vinegar');
});
