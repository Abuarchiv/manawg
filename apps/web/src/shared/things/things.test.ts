import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import test from 'node:test';
import { choreThing, eventThing, expenseThing, groceryThing, type Thing, thingUrl } from './index';
import { SIZES } from './sizes';

test('the more specific word wins', () => {
	assert.equal(groceryThing('Zahnpasta'), 'toothpaste');
	assert.equal(groceryThing('2 Pasta'), 'pasta');
	assert.equal(groceryThing('Hafermilch'), 'oatmilk');
	assert.equal(groceryThing('Schokomilch'), 'chocolate');
	assert.equal(groceryThing('Erdnussbutter'), 'peanutbutter');
	assert.equal(groceryThing('Beeren'), 'raspberries');
	assert.equal(groceryThing('Erdbeeren'), 'strawberry');
	assert.equal(groceryThing('Eistee'), 'icedtea');
	assert.equal(groceryThing('Knoblauch'), 'garlic');
	assert.equal(groceryThing('Popcorn'), 'popcorn');
	assert.equal(groceryThing('Backpulver'), undefined);
	assert.equal(groceryThing('Müllbeutel 35 l'), 'trashbag');
	assert.equal(groceryThing('Patatas fritas'), 'chips');
	assert.equal(choreThing('Flur saugen'), 'vacuum');
	assert.equal(choreThing('Staub wischen'), 'cloth');
	assert.equal(choreThing('Wasserkocher entkalken'), 'kettle');
	assert.equal(choreThing('Küche wischen'), 'mop');
	assert.equal(choreThing('Kühlschrank ausräumen'), 'fridge');
	assert.equal(choreThing('Take out the bins'), 'trashbag');
	assert.equal(choreThing('Gelbe Tonne rausstellen'), 'yellowbin');
	assert.equal(choreThing('Papiermüll'), 'bluebin');
	assert.equal(choreThing('Klopapier auffüllen'), 'toiletpaper');
	assert.equal(groceryThing('Küchenrolle'), 'kitchenroll');
	assert.equal(choreThing('Limpiar el baño'), 'spray');
	assert.equal(choreThing('Steuererklärung'), 'gloves');
	assert.equal(eventThing('Zwischen 10 und 14 Uhr'), undefined);
	assert.equal(eventThing('Heizungsableser'), 'radiator');
	assert.equal(eventThing('Spieleabend'), 'dice');
	assert.equal(eventThing('Yoga'), 'mat');
	assert.equal(expenseThing('Strom Dezember'), 'bulb');
	assert.equal(expenseThing('dm'), 'shampoo');
	assert.equal(expenseThing('Verlängerungskabel'), 'powerstrip');
	assert.equal(expenseThing('Kaffee und Kuchen'), 'cake');
	assert.equal(expenseThing('Getränke für die Party'), 'disco');
	assert.equal(expenseThing('Spülmittel und Schwämme'), 'dishsoap');
	assert.equal(expenseThing('Irgendwas'), 'receipt');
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
