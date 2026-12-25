import assert from 'node:assert/strict';
import test from 'node:test';
import { parseExpenseCategory, resolveDefaultCategory } from './expense-default-category';

const expenses = [
	{ description: 'Milch', category: 'groceries', paidByMemberId: 'me' },
	{ description: 'milch ', category: 'other', paidByMemberId: 'me' },
	{ description: 'Vereinsbeitrag', category: 'household', paidByMemberId: 'other' },
	{ description: 'Strom', category: 'housing', paidByMemberId: 'me' },
] as const;

const resolve = (description: string, lastCategory: 'leisure' | null = null) =>
	resolveDefaultCategory({ description, expenses, memberId: 'me', lastCategory });

test('uses the category of the latest own expense with an equal description', () => {
	assert.equal(resolve('Milch'), 'groceries');
	assert.equal(resolve('  MILCH  '), 'groceries');
	assert.equal(resolve('Strom', 'leisure'), 'housing');
});

test('ignores expenses paid by someone else', () => {
	assert.equal(resolve('Vereinsbeitrag'), 'other');
	assert.equal(resolve('Vereinsbeitrag', 'leisure'), 'leisure');
});

test('falls back to the last used category, then to other', () => {
	assert.equal(resolve('Dies und das', 'leisure'), 'leisure');
	assert.equal(resolve('', 'leisure'), 'leisure');
	assert.equal(resolve('Dies und das'), 'other');
	assert.equal(resolve('   '), 'other');
});

test('follows the words of a new description before the last used category', () => {
	const words = {
		Wocheneinkauf: 'groceries',
		Hafermilch: 'groceries',
		'Pizza am Freitag': 'leisure',
		Klopapier: 'household',
		Glühbirnen: 'household',
		Stromrechnung: 'housing',
		Miete: 'housing',
		'Train tickets': 'transport',
	};
	for (const [description, category] of Object.entries(words)) {
		assert.equal(resolve(description), category, description);
	}
	assert.equal(resolve('Miete', 'leisure'), 'housing');
});

test('the hint of a link beats the words, but not an earlier expense', () => {
	const hinted = (description: string) =>
		resolveDefaultCategory({
			description,
			expenses,
			memberId: 'me',
			hint: 'groceries',
			lastCategory: null,
		});
	assert.equal(hinted('Klopapier'), 'groceries');
	assert.equal(hinted('Strom'), 'housing');
});

test('parseExpenseCategory accepts only known codes', () => {
	assert.equal(parseExpenseCategory('transport'), 'transport');
	assert.equal(parseExpenseCategory('rent'), null);
	assert.equal(parseExpenseCategory(undefined), null);
});
