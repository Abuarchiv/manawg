import assert from 'node:assert/strict';
import test from 'node:test';
import type { Expense } from './expense-types';

const { suggestRecurringExpense } = await import('./recurring-suggestion');

const members = [
	{ id: 'a', active: true },
	{ id: 'b', active: true },
];

const booking = (day: string, over: Partial<Expense> = {}): Expense => ({
	id: `e-${day}-${over.description ?? ''}`,
	paidByMemberId: 'a',
	amountCents: 3290,
	currency: 'EUR',
	description: 'Internet',
	category: 'housing',
	imageUrl: null,
	// Noon of the device's day, so the day is the same in every time zone.
	occurredAt: new Date(`${day}T12:00`).toISOString(),
	createdAt: `${day}T12:00:00.000Z`,
	updatedAt: `${day}T12:00:00.000Z`,
	splits: ['a', 'b'].map((id) => ({
		id: `${day}-${id}`,
		debtorMemberId: id,
		amountCents: 1645,
		settledAt: null,
	})),
	...over,
});

const monthly = [booking('2027-01-05'), booking('2027-02-05')];

const suggest = (
	expenses: Expense[],
	over: { templates?: { description: string }[]; now?: string } = {},
) =>
	suggestRecurringExpense({
		timeZone: 'Europe/Berlin',
		expenses,
		templates: over.templates ?? [],
		members,
		memberId: 'a',
		currency: 'EUR',
		now: new Date(over.now ?? '2027-02-20T12:00:00.000Z'),
	});

test('two bookings a month apart become the values of a new template', () => {
	const found = suggest(monthly);
	assert.ok(found);
	assert.equal(found.key, 'internet');
	assert.equal(found.count, 2);
	const { nextDueAt, ...values } = found.values;
	// Noon of the device's day: compare the day, not the hour.
	assert.equal(nextDueAt.slice(0, 10), '2027-03-05');
	assert.deepEqual(values, {
		description: 'Internet',
		category: 'housing',
		amountCents: 3290,
		currency: 'EUR',
		paidByMemberId: 'a',
		intervalMonths: 1,
		splits: [
			{ debtorMemberId: 'a', amountCents: 1645 },
			{ debtorMemberId: 'b', amountCents: 1645 },
		],
	});
});

test('the gap to the booking before is 25 to 35 days', () => {
	const gap = (earlier: string) => suggest([booking(earlier), booking('2027-02-05')]);
	assert.equal(gap('2027-01-12'), null); // 24 days
	assert.ok(gap('2027-01-11')); // 25
	assert.ok(gap('2027-01-01')); // 35
	assert.equal(gap('2026-12-31'), null); // 36
	// Weekly groceries: the direct predecessor is a week old.
	assert.equal(suggest([...monthly, booking('2027-01-29')]), null);
});

test('the amount may differ by 5 % of the latest one', () => {
	const pair = (previous: number) =>
		suggest([
			booking('2027-01-05', { amountCents: previous }),
			booking('2027-02-05', { amountCents: 10000 }),
		]);
	assert.equal(pair(10500)?.values.amountCents, 10000);
	assert.equal(pair(10501), null);
});

test('a template with the same title stops the suggestion', () => {
	assert.equal(suggest(monthly, { templates: [{ description: '  INTERNET ' }] }), null);
});

test('only what the viewer paid counts', () => {
	assert.equal(suggest(monthly.map((expense) => ({ ...expense, paidByMemberId: 'b' }))), null);
});

test('the next date is the next free month day after today', () => {
	const next = (expenses: Expense[], now: string) =>
		suggest(expenses, { now })?.values.nextDueAt.slice(0, 10);
	assert.equal(next(monthly, '2027-03-10T12:00:00.000Z'), '2027-04-05');
	assert.equal(
		next([booking('2026-12-31'), booking('2027-01-31')], '2027-02-10T12:00:00.000Z'),
		'2027-02-28',
	);
});

test('a booking a template made does not count in the chain', () => {
	// The template "Netflix" booked January and was renamed; February was typed by hand.
	const found = suggest(
		[
			booking('2027-01-05', { description: 'Netflix', recurringExpenseId: 't1' }),
			booking('2027-02-05', { description: 'Netflix' }),
		],
		{ templates: [{ description: 'Streaming' }] },
	);
	assert.equal(found, null);
});

test('bookings from before a currency switch suggest nothing', () => {
	assert.equal(suggest(monthly.map((entry) => ({ ...entry, currency: 'CHF' }))), null);
});
