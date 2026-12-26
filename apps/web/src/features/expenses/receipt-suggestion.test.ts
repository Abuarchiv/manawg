import assert from 'node:assert/strict';
import test from 'node:test';

const { foundNothing, receiptSuggestion } = await import('./receipt-suggestion');
const { DESCRIPTION_MAX_LENGTH } = await import('./expense-constants');

const receipt = { amountCents: 368, merchant: 'REWE', date: '2026-12-28T12:00:00.000Z' };
const current = { amountStr: '', description: '', occurredOn: '2026-12-29', datePicked: false };

test('an empty form takes amount, shop and day', () => {
	assert.deepEqual(receiptSuggestion(receipt, current, 'de'), {
		amountCents: 368,
		description: 'REWE',
		occurredOn: '2026-12-28',
	});
});

test('a typed title and a picked day stay; a different amount is offered', () => {
	const typed = { ...current, amountStr: '5,00', description: 'Wocheneinkauf', datePicked: true };
	assert.deepEqual(receiptSuggestion(receipt, typed, 'de'), {
		amountCents: 368,
		description: null,
		occurredOn: null,
	});
});

test('a form that already matches gets no offer, though something was read', () => {
	const done = { ...current, amountStr: '3.68', description: 'x', occurredOn: '2026-12-28' };
	assert.equal(receiptSuggestion(receipt, done, 'en'), null);
	assert.equal(foundNothing(receipt), false);
});

test('a receipt without amount, shop or day found nothing', () => {
	const empty = { amountCents: null, merchant: null, date: null };
	assert.equal(foundNothing(empty), true);
	assert.equal(foundNothing({ ...empty, amountCents: 0 }), true);
	assert.equal(receiptSuggestion(empty, current, 'de'), null);
});

test('a long shop name is cut to the length of a title', () => {
	const long = { ...receipt, merchant: 'R'.repeat(DESCRIPTION_MAX_LENGTH + 10) };
	assert.equal(receiptSuggestion(long, current, 'de')?.description?.length, DESCRIPTION_MAX_LENGTH);
});
