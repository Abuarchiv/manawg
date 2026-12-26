import assert from 'node:assert/strict';
import test from 'node:test';

const { PASTE_MAX, planShoppingPaste } = await import('@/features/shopping/shopping-paste');

const NONE: { name: string; boughtAt: string | null }[] = [];
const open = (...names: string[]) => names.map((name) => ({ name, boughtAt: null }));
const plan = (text: string, items = NONE) => planShoppingPaste(text, 'de', items);
const names = (text: string, items = NONE) => plan(text, items)?.rows.map((row) => row.name);
const numbered = Array.from({ length: 30 }, (_, i) => `A${i + 1}`);

test('a single entry is left to the field', () => {
	assert.equal(plan('Milch'), null);
	assert.equal(plan('Milch\n'), null);
	assert.equal(plan('1,5 l Milch'), null);
});

test('every entry gets its amount', () => {
	assert.deepEqual(plan('2 Milch\n500 g Mehl\nBrot'), {
		rows: [
			{ name: 'Milch', quantity: '2' },
			{ name: 'Mehl', quantity: '500 g' },
			{ name: 'Brot', quantity: null },
		],
		onList: [],
		rest: 0,
	});
	assert.deepEqual(plan('2 bottles of oat milk\nMehl 500g')?.rows, [
		{ name: 'oat milk', quantity: '2 bottles' },
		{ name: 'Mehl', quantity: '500 g' },
	]);
	assert.deepEqual(plan('3,5 % Milch\nBrot')?.rows[0], { name: '3,5 % Milch', quantity: null });
});

test('commas, semicolons, bullets, numbers and checkboxes separate entries', () => {
	assert.deepEqual(names('Milch, Eier; Brot'), ['Milch', 'Eier', 'Brot']);
	assert.deepEqual(plan('- [ ] Milch\n2. Eier\n☐ Brot\n• Käse')?.rows, [
		{ name: 'Milch', quantity: null },
		{ name: 'Eier', quantity: null },
		{ name: 'Brot', quantity: null },
		{ name: 'Käse', quantity: null },
	]);
	assert.deepEqual(names('1) Milch\n- [x] Käse\n[] Eier'), ['Milch', 'Käse', 'Eier']);
});

test('what is open on the list is skipped, what was bought is not', () => {
	const skipped = plan('Milch\nBrot', open(' milch '));
	assert.deepEqual(skipped?.rows, [{ name: 'Brot', quantity: null }]);
	assert.deepEqual(skipped?.onList, ['Milch']);
	const bought = [{ name: 'Milch', boughtAt: '2026-01-01T00:00:00Z' }];
	assert.deepEqual(names('Milch\nBrot', bought), ['Milch', 'Brot']);
	assert.deepEqual(plan('Milch\nEier', open('Milch', 'Eier')), {
		rows: [],
		onList: ['Milch', 'Eier'],
		rest: 0,
	});
});

test('repeats within the paste count once', () => {
	assert.deepEqual(names('Brot\nbrot\nEier'), ['Brot', 'Eier']);
});

test('only the first entries are taken, the others are counted', () => {
	const long = plan(numbered.join('\n'));
	assert.deepEqual(
		long?.rows.map((row) => row.name),
		numbered.slice(0, PASTE_MAX),
	);
	assert.equal(long?.rest, 5);
	const after = plan(numbered.join('\n'), open(...numbered.slice(0, 25)));
	assert.deepEqual(
		after?.rows.map((row) => row.name),
		numbered.slice(25),
	);
	assert.equal(after?.rest, 0);
	assert.equal(after?.onList.length, 25);
});
