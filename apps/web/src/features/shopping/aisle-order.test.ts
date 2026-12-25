import assert from 'node:assert/strict';
import test from 'node:test';
import { aisleOf, holdAisleOrder } from './aisle-order';

const rows = (...names: string[]) => names.map((name) => ({ id: name, name }));
const names = (list: { name: string }[]) => list.map((row) => row.name);

test('from six items on the list follows the way through the shop', () => {
	const list = rows('Klopapier', 'Bier', 'Nudeln', 'Milch', 'Brot', 'Äpfel', 'Geschenk');
	assert.deepEqual(names(holdAisleOrder(list, null)), [
		'Äpfel',
		'Brot',
		'Milch',
		'Nudeln',
		'Bier',
		'Klopapier',
		'Geschenk',
	]);
});

test('below six items nothing changes', () => {
	const list = rows('Klopapier', 'Bier', 'Nudeln', 'Milch', 'Äpfel');
	assert.deepEqual(names(holdAisleOrder(list, null)), names(list));
});

test('a shown order stays: new items join at the end, ticked ones just leave', () => {
	const held = ['Äpfel', 'Brot', 'Bier'];
	const now = rows('Bier', 'Äpfel', 'Milch', 'Gurke');
	assert.deepEqual(names(holdAisleOrder(now, held)), ['Äpfel', 'Bier', 'Milch', 'Gurke']);
});

test('preserved tomatoes stand with the pantry', () => {
	assert.equal(aisleOf('Passierte Tomaten'), aisleOf('Nudeln'));
	assert.notEqual(aisleOf('Tomaten'), aisleOf('Nudeln'));
});
