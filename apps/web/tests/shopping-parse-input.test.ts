import assert from 'node:assert/strict';
import test from 'node:test';
import { parseShoppingInput } from '../src/features/shopping/parse-shopping-input.ts';

test('English unit words stay in the quantity', () => {
	assert.deepEqual(parseShoppingInput('2 packs pasta'), { name: 'pasta', quantity: '2 packs' });
	assert.deepEqual(parseShoppingInput('3 rolls toilet paper'), {
		name: 'toilet paper',
		quantity: '3 rolls',
	});
	assert.deepEqual(parseShoppingInput('4 pcs eggs'), { name: 'eggs', quantity: '4 pcs' });
	assert.deepEqual(parseShoppingInput('2 cans beans'), { name: 'beans', quantity: '2 cans' });
	assert.deepEqual(parseShoppingInput('1.5 litres milk'), { name: 'milk', quantity: '1.5 litres' });
});

test('German unit words keep matching', () => {
	assert.deepEqual(parseShoppingInput('2 Rollen Klopapier'), {
		name: 'Klopapier',
		quantity: '2 Rollen',
	});
});

test('everyday German packaging words stay in the quantity', () => {
	for (const [input, quantity, name] of [
		['2 Tüten Chips', '2 Tüten', 'Chips'],
		['3 Becher Joghurt', '3 Becher', 'Joghurt'],
		['1 Kasten Wasser', '1 Kasten', 'Wasser'],
		['2 Kisten Bier', '2 Kisten', 'Bier'],
		['1 Tafel Schokolade', '1 Tafel', 'Schokolade'],
		['1 Netz Orangen', '1 Netz', 'Orangen'],
		['2 Pakete Mehl', '2 Pakete', 'Mehl'],
		['1 Tube Zahnpasta', '1 Tube', 'Zahnpasta'],
		['4 Becher', '4', 'Becher'],
		['2 Tafelkreide', '2', 'Tafelkreide'],
	] as const) {
		assert.deepEqual(parseShoppingInput(input), { name, quantity });
	}
});

test('a packaging word that is the item itself stays in the name', () => {
	for (const [input, quantity, name] of [
		['20 Becher mit Deckel', '20', 'Becher mit Deckel'],
		['2 Tüten für Biomüll', '2', 'Tüten für Biomüll'],
		['1 Netz für Wäsche', '1', 'Netz für Wäsche'],
		['1 Stange zum Aufhängen', '1', 'Stange zum Aufhängen'],
		['1 Tafel und Kreide', '1', 'Tafel und Kreide'],
		['20 Becher & Teller', '20', 'Becher & Teller'],
		['20 Becher (groß)', '20', 'Becher (groß)'],
		['2 jars with lids', '2', 'jars with lids'],
		['2 botes con tapa', '2', 'botes con tapa'],
		['1 Netz Minzblätter', '1 Netz', 'Minzblätter'],
		['2 Tüten Mitbringsel', '2 Tüten', 'Mitbringsel'],
		['2 Packungen (500 g) Nudeln', '2 Packungen', '(500 g) Nudeln'],
		['500 g (Bio)', '500 g', '(Bio)'],
	] as const) {
		assert.deepEqual(parseShoppingInput(input), { name, quantity });
	}
});

test('further English and German unit words stay in the quantity', () => {
	assert.deepEqual(parseShoppingInput('2 liters milk'), { name: 'milk', quantity: '2 liters' });
	assert.deepEqual(parseShoppingInput('2 lb flour'), { name: 'flour', quantity: '2 lb' });
	assert.deepEqual(parseShoppingInput('3 bags rice'), { name: 'rice', quantity: '3 bags' });
	assert.deepEqual(parseShoppingInput('2 Gläser Gurken'), {
		name: 'Gurken',
		quantity: '2 Gläser',
	});
	assert.deepEqual(parseShoppingInput('1 Bund Radieschen'), {
		name: 'Radieschen',
		quantity: '1 Bund',
	});
});

test('an English "of" after the unit is not part of the name', () => {
	assert.deepEqual(parseShoppingInput('2 packs of oat milk'), {
		name: 'oat milk',
		quantity: '2 packs',
	});
	assert.deepEqual(parseShoppingInput('1 kg of flour'), { name: 'flour', quantity: '1 kg' });
	assert.deepEqual(parseShoppingInput('500 g of butter'), { name: 'butter', quantity: '500 g' });
	assert.deepEqual(parseShoppingInput('2 packs pasta'), { name: 'pasta', quantity: '2 packs' });
	assert.deepEqual(parseShoppingInput('2 Packungen Hafermilch'), {
		name: 'Hafermilch',
		quantity: '2 Packungen',
	});
	assert.deepEqual(parseShoppingInput('7Up'), { name: '7Up', quantity: null });
	assert.deepEqual(parseShoppingInput('2 of'), { name: 'of', quantity: '2' });
});

test('Spanish unit words stay in the quantity and the "de" after them is dropped', () => {
	assert.deepEqual(parseShoppingInput('2 paquetes de pasta'), {
		name: 'pasta',
		quantity: '2 paquetes',
	});
	assert.deepEqual(parseShoppingInput('1,5 litros leche'), {
		name: 'leche',
		quantity: '1,5 litros',
	});
	assert.deepEqual(parseShoppingInput('2 De Cecco Spaghetti'), {
		name: 'De Cecco Spaghetti',
		quantity: '2',
	});
});

test('the Spanish "de" is also dropped after metric units, a capitalised "De" brand stays', () => {
	assert.deepEqual(parseShoppingInput('2 kg de arroz'), { name: 'arroz', quantity: '2 kg' });
	assert.deepEqual(parseShoppingInput('2 l de leche'), { name: 'leche', quantity: '2 l' });
	assert.deepEqual(parseShoppingInput('500 ml de aceite'), { name: 'aceite', quantity: '500 ml' });
	assert.deepEqual(parseShoppingInput('2 g de sal'), { name: 'sal', quantity: '2 g' });
	assert.deepEqual(parseShoppingInput('2 kilos de patatas'), {
		name: 'patatas',
		quantity: '2 kilos',
	});
	assert.deepEqual(parseShoppingInput('2 kg De Cecco Spaghetti'), {
		name: 'De Cecco Spaghetti',
		quantity: '2 kg',
	});
	assert.deepEqual(parseShoppingInput('2 kg dessert'), { name: 'dessert', quantity: '2 kg' });
});

test('the Spanish "de" is dropped after a unit glued to the amount', () => {
	assert.deepEqual(parseShoppingInput('2kg de arroz'), { name: 'arroz', quantity: '2kg' });
	assert.deepEqual(parseShoppingInput('500g de harina'), { name: 'harina', quantity: '500g' });
	assert.deepEqual(parseShoppingInput('1,5l de leche'), { name: 'leche', quantity: '1,5l' });
	assert.deepEqual(parseShoppingInput('2paquetes de pasta'), {
		name: 'pasta',
		quantity: '2paquetes',
	});
});

test('a capitalised "De" after a unit is kept as part of the name', () => {
	assert.deepEqual(parseShoppingInput('2 Paquetes De pasta'), {
		name: 'De pasta',
		quantity: '2 Paquetes',
	});
});
