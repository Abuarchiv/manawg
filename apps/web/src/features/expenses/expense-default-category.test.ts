import assert from 'node:assert/strict';
import test from 'node:test';
import {
	importCategory,
	parseExpenseCategory,
	resolveDefaultCategory,
} from './expense-default-category';

const expenses = [
	{ description: 'Milch', category: 'groceries', paidByMemberId: 'me' },
	{ description: 'milch ', category: 'other', paidByMemberId: 'me' },
	{ description: 'Vereinsbeitrag', category: 'household', paidByMemberId: 'other' },
	{ description: 'Strom', category: 'housing', paidByMemberId: 'me' },
] as const;

const resolve = (description: string, lastCategory: 'leisure' | null = null) =>
	resolveDefaultCategory({ description, expenses, memberId: 'me', lastCategory, ui: 'de' });

test('uses the category of the latest own expense with an equal description', () => {
	assert.equal(resolve('Milch'), 'groceries');
	assert.equal(resolve('  MILCH  '), 'groceries');
	assert.equal(resolve('Strom', 'leisure'), 'housing');
});

test('learns the category another member chose, whatever the number or accents', () => {
	assert.equal(resolve('Vereinsbeitrag', 'leisure'), 'household');
	assert.equal(resolve('vereinsbeitrag 2026'), 'household');
	const flat = [
		{ description: 'Müller Drogerie', category: 'leisure', paidByMemberId: 'a' },
	] as const;
	const forMemberB = (description: string) =>
		resolveDefaultCategory({
			description,
			expenses: flat,
			memberId: 'b',
			lastCategory: null,
			ui: 'de',
		});
	assert.equal(forMemberB('Muller Drogerie 12.05.'), 'leisure');
	// Numbers alone are no description to learn from.
	const numbers = [{ description: '12', category: 'leisure', paidByMemberId: 'a' }] as const;
	assert.equal(
		resolveDefaultCategory({
			description: '13',
			expenses: numbers,
			memberId: 'b',
			lastCategory: null,
			ui: 'de',
		}),
		'other',
	);
});

test('the own expense beats a newer one of another member', () => {
	const both = [
		{ description: 'Kiosk', category: 'leisure', paidByMemberId: 'other' },
		{ description: 'Kiosk', category: 'household', paidByMemberId: 'me' },
	] as const;
	assert.equal(
		resolveDefaultCategory({
			description: 'kiosk',
			expenses: both,
			memberId: 'me',
			lastCategory: null,
			ui: 'de',
		}),
		'household',
	);
});

test('knows the frequent bills of a flat', () => {
	for (const description of ['Wasserrechnung', 'Wasserkosten', 'water bill', 'Factura del agua'])
		assert.equal(resolve(description), 'housing', description);
	for (const description of [
		'Handyrechnung',
		'Gasrechnung',
		'Versicherung',
		'Haftpflicht',
		'Müllgebühren',
	])
		assert.equal(resolve(description), 'housing', description);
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
			ui: 'de',
		});
	assert.equal(hinted('Klopapier'), 'groceries');
	assert.equal(hinted('Strom'), 'housing');
});

test('parseExpenseCategory accepts only known codes', () => {
	assert.equal(parseExpenseCategory('transport'), 'transport');
	assert.equal(parseExpenseCategory('rent'), null);
	assert.equal(parseExpenseCategory(undefined), null);
});

test('an imported row takes the category its words name, else other', () => {
	assert.equal(importCategory('Wocheneinkauf', 'de'), 'groceries');
	assert.equal(importCategory('Geschenk Lisa', 'de'), 'other');
	assert.equal(importCategory('', 'de'), 'other');
});

test('reads Portuguese rent from both sides of the Atlantic, not the hire of things', () => {
	const rents = [
		'Renda de janeiro',
		'Aluguel',
		'Aluguel do mês',
		'Aluguer da casa',
		'Aluguer do apartamento',
		'Aluguer do quarto',
	];
	for (const description of rents)
		assert.equal(importCategory(description, 'pt'), 'housing', description);
	const hires = [
		'Aluguer de equipamento',
		'Aluguel de carro',
		'Aluguel de um carro',
		'Aluguel de bicicleta',
		'Aluguel de carros',
		'Aluguel de bicicletas',
		'Aluguel de patinete',
		'Aluguel de equipamentos',
	];
	for (const description of hires)
		assert.notEqual(importCategory(description, 'pt'), 'housing', description);
});
