import assert from 'node:assert/strict';
import test from 'node:test';

const { buildShelf } = await import('../src/app/wg/[code]/shopping/shopping-suggestions.ts');

const NOW = Date.parse('2026-10-26T12:00:00Z');
const HOUR = 60 * 60 * 1000;
const STAPLES = ['Milch', 'Brot'];

const stock = (name: string, quantity: number, threshold: number, decrementCount30d = 0) =>
	({ id: name, name, quantity, threshold, decrementCount30d }) as never;

const entry = (name: string, boughtAt: string | null) =>
	({ id: name, name, boughtAt, createdAt: '2026-10-01T00:00:00Z' }) as never;

const bought = (hours: number) => new Date(NOW - hours * HOUR).toISOString();

const shelf = (items: never[], inventory: never[] = []) => {
	const { label, names, low } = buildShelf({ items, inventory, staples: STAPLES, now: NOW });
	return { label: label.key.replace('shopping.suggestions.', ''), names, low: [...low] };
};

test('low stock comes first, then the most used, then earlier purchases, each name once', () => {
	assert.deepEqual(
		shelf(
			[entry('Reis', null), entry('Salz', bought(40)), entry('Butter', bought(50))],
			[
				stock('Tee', 0, 1, 2),
				stock('Reis', 0, 1, 9),
				stock('Mehl', 5, 1, 3),
				stock('Salz', 5, 1, 7),
			],
		),
		{ label: 'earlier', names: ['Tee', 'Salz', 'Mehl', 'Butter'], low: ['Tee'] },
	);
});

test('the label says what is true for all of them, single tiles are not marked then', () => {
	const names = ['Tee', 'Reis', 'Mehl', 'Salz'];
	assert.deepEqual(shelf([], names.map((name) => stock(name, 0, 1)) as never[]), {
		label: 'lowStock',
		names,
		low: [],
	});
	assert.deepEqual(shelf([], names.map((name, index) => stock(name, 5, 1, 9 - index)) as never[]), {
		label: 'frequent',
		names,
		low: [],
	});
});

test('staples fill a shelf with too few names, without what is there already', () => {
	assert.deepEqual(shelf([entry('Brot', null)], [stock('Tee', 0, 1)]), {
		label: 'staples',
		names: ['Tee', 'Milch'],
		low: ['Tee'],
	});
	assert.deepEqual(shelf([]), { label: 'staples', names: STAPLES, low: [] });
});

test('items bought within 24 hours are not suggested again, older ones are', () => {
	const { names } = shelf(
		[entry('Milch', bought(2)), entry('Brot', bought(30))],
		[stock('Milch', 0, 1), stock('Brot', 0, 1)],
	);
	assert.deepEqual(names, ['Brot']);
});

test('at most twelve names are offered', () => {
	const inventory = Array.from({ length: 15 }, (_, index) => stock(`Artikel ${index}`, 0, 1));
	const { label, names } = shelf([], inventory);
	assert.equal(names.length, 12);
	assert.equal(label, 'lowStock');
});

test('earlier purchases are offered newest first', () => {
	const { names } = shelf([
		entry('Reis', null),
		entry('Butter', bought(90)),
		entry('Eier', bought(30)),
		entry('Reis', bought(40)),
	]);
	assert.deepEqual(names, ['Eier', 'Butter', 'Milch', 'Brot']);
});
