import assert from 'node:assert/strict';
import test from 'node:test';

const { receiptDay, receiptOutcome, receiptSuggestion } = await import('./receipt-suggestion');
const { DESCRIPTION_MAX_LENGTH } = await import('./expense-constants');

const receipt = { amountCents: 368, merchant: 'REWE', date: '2026-12-28T12:00:00.000Z' };
const current = { amountStr: '', description: '', occurredOn: '2026-12-29', datePicked: false };

test('an empty form takes amount, shop and day', () => {
	assert.deepEqual(receiptSuggestion(receipt, current, 'EUR', 'de'), {
		amountCents: 368,
		description: 'REWE',
		occurredOn: '2026-12-28',
	});
});

test('a typed title and a picked day stay; a different amount is offered', () => {
	const typed = { ...current, amountStr: '5,00', description: 'Wocheneinkauf', datePicked: true };
	assert.deepEqual(receiptSuggestion(receipt, typed, 'EUR', 'de'), {
		amountCents: 368,
		description: null,
		occurredOn: null,
	});
});

test('a form that already matches gets no offer, only word that the amount matches', () => {
	const done = { ...current, amountStr: '3.68', description: 'x', occurredOn: '2026-12-28' };
	assert.equal(receiptSuggestion(receipt, done, 'EUR', 'en'), null);
	assert.deepEqual(receiptOutcome(receipt, done, 'EUR', 'en'), { kind: 'matches' });
});

test('an amount that was never read is not said to match', () => {
	const typed = { ...current, amountStr: '50', description: 'Wocheneinkauf' };
	const unread = { amountCents: null, merchant: 'REWE Markt', date: null };
	assert.deepEqual(receiptOutcome(unread, typed, 'EUR', 'de'), { kind: 'nothing' });
	assert.deepEqual(receiptOutcome({ ...unread, amountCents: 0 }, typed, 'EUR', 'de'), {
		kind: 'nothing',
	});
});

test('a day of another year is shown with its year', () => {
	const now = new Date('2026-12-29T12:00:00.000Z');
	assert.equal(receiptDay('2026-12-28', 'de', now), '28.12.');
	assert.equal(receiptDay('2025-12-28', 'de', now), '28.12.2025');
});

test('a long shop name is cut to the length of a title', () => {
	const long = { ...receipt, merchant: 'R'.repeat(DESCRIPTION_MAX_LENGTH + 10) };
	assert.equal(
		receiptSuggestion(long, current, 'EUR', 'de')?.description?.length,
		DESCRIPTION_MAX_LENGTH,
	);
});
