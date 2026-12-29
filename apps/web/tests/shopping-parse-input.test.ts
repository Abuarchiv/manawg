import assert from 'node:assert/strict';
import test from 'node:test';
import { splitShoppingList } from '../src/core/utils/split-shopping-list.ts';
import { parseShoppingInput } from '../src/features/shopping/parse-shopping-input.ts';
import { typedItems } from '../src/features/shopping/shopping-paste.ts';

test('English unit words stay in the quantity', () => {
	assert.deepEqual(parseShoppingInput('2 packs pasta', 'de'), {
		name: 'pasta',
		quantity: '2 packs',
	});
	assert.deepEqual(parseShoppingInput('3 rolls toilet paper', 'de'), {
		name: 'toilet paper',
		quantity: '3 rolls',
	});
	assert.deepEqual(parseShoppingInput('4 pcs eggs', 'de'), { name: 'eggs', quantity: '4 pcs' });
	assert.deepEqual(parseShoppingInput('2 cans beans', 'de'), { name: 'beans', quantity: '2 cans' });
	assert.deepEqual(parseShoppingInput('1.5 litres milk', 'de'), {
		name: 'milk',
		quantity: '1.5 litres',
	});
});

test('German unit words keep matching', () => {
	assert.deepEqual(parseShoppingInput('2 Rollen Klopapier', 'de'), {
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
		assert.deepEqual(parseShoppingInput(input, 'de'), { name, quantity });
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
		assert.deepEqual(parseShoppingInput(input, 'de'), { name, quantity });
	}
});

test('further English and German unit words stay in the quantity', () => {
	assert.deepEqual(parseShoppingInput('2 liters milk', 'de'), {
		name: 'milk',
		quantity: '2 liters',
	});
	assert.deepEqual(parseShoppingInput('2 lb flour', 'de'), { name: 'flour', quantity: '2 lb' });
	assert.deepEqual(parseShoppingInput('3 bags rice', 'de'), { name: 'rice', quantity: '3 bags' });
	assert.deepEqual(parseShoppingInput('2 Gläser Gurken', 'de'), {
		name: 'Gurken',
		quantity: '2 Gläser',
	});
	assert.deepEqual(parseShoppingInput('1 Bund Radieschen', 'de'), {
		name: 'Radieschen',
		quantity: '1 Bund',
	});
});

test('an English "of" after the unit is not part of the name', () => {
	assert.deepEqual(parseShoppingInput('2 packs of oat milk', 'de'), {
		name: 'oat milk',
		quantity: '2 packs',
	});
	assert.deepEqual(parseShoppingInput('1 kg of flour', 'de'), { name: 'flour', quantity: '1 kg' });
	assert.deepEqual(parseShoppingInput('500 g of butter', 'de'), {
		name: 'butter',
		quantity: '500 g',
	});
	assert.deepEqual(parseShoppingInput('2 packs pasta', 'de'), {
		name: 'pasta',
		quantity: '2 packs',
	});
	assert.deepEqual(parseShoppingInput('2 Packungen Hafermilch', 'de'), {
		name: 'Hafermilch',
		quantity: '2 Packungen',
	});
	assert.deepEqual(parseShoppingInput('7Up', 'de'), { name: '7Up', quantity: null });
	assert.deepEqual(parseShoppingInput('2 of', 'de'), { name: 'of', quantity: '2' });
});

test('Spanish unit words stay in the quantity and the "de" after them is dropped', () => {
	assert.deepEqual(parseShoppingInput('2 paquetes de pasta', 'de'), {
		name: 'pasta',
		quantity: '2 paquetes',
	});
	assert.deepEqual(parseShoppingInput('1,5 litros leche', 'de'), {
		name: 'leche',
		quantity: '1,5 litros',
	});
	assert.deepEqual(parseShoppingInput('2 De Cecco Spaghetti', 'de'), {
		name: 'De Cecco Spaghetti',
		quantity: '2',
	});
});

test('the Spanish "de" is also dropped after metric units, a capitalised "De" brand stays', () => {
	assert.deepEqual(parseShoppingInput('2 kg de arroz', 'de'), { name: 'arroz', quantity: '2 kg' });
	assert.deepEqual(parseShoppingInput('2 l de leche', 'de'), { name: 'leche', quantity: '2 l' });
	assert.deepEqual(parseShoppingInput('500 ml de aceite', 'de'), {
		name: 'aceite',
		quantity: '500 ml',
	});
	assert.deepEqual(parseShoppingInput('2 g de sal', 'de'), { name: 'sal', quantity: '2 g' });
	assert.deepEqual(parseShoppingInput('2 kilos de patatas', 'de'), {
		name: 'patatas',
		quantity: '2 kilos',
	});
	assert.deepEqual(parseShoppingInput('2 kg De Cecco Spaghetti', 'de'), {
		name: 'De Cecco Spaghetti',
		quantity: '2 kg',
	});
	assert.deepEqual(parseShoppingInput('2 kg dessert', 'de'), { name: 'dessert', quantity: '2 kg' });
});

test('the Spanish "de" is dropped after a unit glued to the amount', () => {
	assert.deepEqual(parseShoppingInput('2kg de arroz', 'de'), { name: 'arroz', quantity: '2kg' });
	assert.deepEqual(parseShoppingInput('500g de harina', 'de'), {
		name: 'harina',
		quantity: '500g',
	});
	assert.deepEqual(parseShoppingInput('1,5l de leche', 'de'), { name: 'leche', quantity: '1,5l' });
	assert.deepEqual(parseShoppingInput('2paquetes de pasta', 'de'), {
		name: 'pasta',
		quantity: '2paquetes',
	});
});

test('a capitalised "De" after a unit is kept as part of the name', () => {
	assert.deepEqual(parseShoppingInput('2 Paquetes De pasta', 'de'), {
		name: 'De pasta',
		quantity: '2 Paquetes',
	});
});

test('a quantity after the name is read', () => {
	for (const [input, quantity, name] of [
		['Milch 2x', '2', 'Milch'],
		['Milch 2 ×', '2', 'Milch'],
		['Mehl 500g', '500 g', 'Mehl'],
		['Wein 0,75 l', '0,75 l', 'Wein'],
		['Nudeln 2 Pkg', '2 Pkg', 'Nudeln'],
	] as const) {
		assert.deepEqual(parseShoppingInput(input, 'de'), { name, quantity });
	}
});

test('a trailing number that belongs to the product stays in the name', () => {
	for (const input of [
		'Vitamin B 12',
		'Milch 3,5 %',
		'Müllbeutel für 35 l',
		'Bier 6 x 0,5 l',
		'Persil 3',
		`Kerzen ${'9'.repeat(40)} g`,
	]) {
		assert.deepEqual(parseShoppingInput(input, 'de'), { name: input, quantity: null });
	}
});

test('further unit spellings are read', () => {
	for (const [input, quantity, name] of [
		['2 Pkg Nudeln', '2 Pkg', 'Nudeln'],
		['1 St. Butter', '1 St.', 'Butter'],
		['200gr Käse', '200gr', 'Käse'],
		['2 cartons of milk', '2 cartons', 'milk'],
		['2 dozen eggs', '2 dozen', 'eggs'],
	] as const) {
		assert.deepEqual(parseShoppingInput(input, 'de'), { name, quantity });
	}
});

test('a percentage is part of the product, not an amount', () => {
	for (const input of ['3,5 % Milch', '1,5% Milch', '100 % Saft']) {
		assert.deepEqual(parseShoppingInput(input, 'de'), { name: input, quantity: null });
	}
});

test('words of every language are read whatever the interface language is', () => {
	assert.deepEqual(parseShoppingInput('3 botellas de leche', 'de'), {
		name: 'leche',
		quantity: '3 botellas',
	});
	assert.deepEqual(parseShoppingInput('2 Flaschen Wasser', 'es'), {
		name: 'Wasser',
		quantity: '2 Flaschen',
	});
});

test('a pasted list is split into items, decimal commas stay', () => {
	assert.deepEqual(splitShoppingList('Milch, Brot\n- 1,5 l Saft'), ['Milch', 'Brot', '1,5 l Saft']);
	assert.deepEqual(splitShoppingList('• Eier 6,Butter; * Salz\r\n\n– Mehl,'), [
		'Eier 6',
		'Butter',
		'Salz',
		'Mehl',
	]);
	assert.deepEqual(splitShoppingList('Salz und Pfeffer and Coca-Cola'), [
		'Salz und Pfeffer and Coca-Cola',
	]);
});

test('an amount alone is no entry of a list', () => {
	const text = 'Milch, 4,50 €, 12€\n3 Euro\n20 zł\n150 Türk Lirası\n2 Brot\nEuro\n🥛';
	assert.deepEqual(splitShoppingList(text), ['Milch', '2 Brot', 'Euro', '🥛']);
});

test('an English "of" after a bare amount is not part of the name', () => {
	for (const ui of ['de', 'en', 'es'] as const) {
		assert.deepEqual(parseShoppingInput('2 of oat milk', ui), { name: 'oat milk', quantity: '2' });
		assert.deepEqual(parseShoppingInput('2 de oat milk', ui), {
			name: 'de oat milk',
			quantity: '2',
		});
	}
});

test('a typed line with commas names several items, a description stays with its item', () => {
	const items = {
		'Eier, Butter, 2 Brote, Zahnpasta': ['Eier', 'Butter', '2 Brote', 'Zahnpasta'],
		'Eier, Butter': ['Eier', 'Butter'],
		'eggs, butter': ['eggs', 'butter'],
		'1,5 l Milch': ['1,5 l Milch'],
		'Milch, laktosefrei': ['Milch, laktosefrei'],
		'Brot; laktosefreie Milch': ['Brot', 'laktosefreie Milch'],
		'Eier, 10 Stück': ['Eier, 10 Stück'],
		'Brot, 2 Milch': ['Brot', '2 Milch'],
	};
	for (const [text, expected] of Object.entries(items))
		assert.deepEqual(typedItems(text, 'de'), expected);
	assert.deepEqual(typedItems('Eggs, butter', 'en'), ['Eggs', 'butter']);
	assert.deepEqual(parseShoppingInput('Eier, 10 Stück', 'de'), {
		name: 'Eier',
		quantity: '10 Stück',
	});
});
