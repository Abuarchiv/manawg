import assert from 'node:assert/strict';
import { test } from 'node:test';

const { renderMessage, serverRootT } = await import('@/core/i18n/server-t');
const {
	recurringAmountError,
	recurringSplitError,
	recurringDueCheck,
	buildRecurringSplits,
	initialEqualParticipants,
	initialManualMap,
} = await import('./recurring-form-model');
const { dayKeyOf } = await import('@/core/utils/flat-day');
const { todayInputValue } = await import('@/core/utils/local-date');

test('amount errors tell too many decimals, too large and too small apart', () => {
	const key = (amount: number | null, raw: string, currency = 'EUR') =>
		recurringAmountError(amount, raw, currency, 'de').key;
	assert.equal(key(null, '12,345'), 'expenses-recurring.form.error.amountDecimals');
	assert.equal(key(null, '12,5', 'JPY'), 'expenses-recurring.form.error.amountDecimals');
	assert.equal(key(2_000_000_000, '20000000'), 'expenses-recurring.form.error.amountMax');
	assert.equal(key(null, 'abc'), 'expenses-recurring.form.error.amountPositive');
});

test('split errors render in both locales', () => {
	assert.equal(
		renderMessage(serverRootT('de'), recurringSplitError('splits_empty')),
		'Die Aufteilung ist leer. Gib mindestens einen Betrag ein.',
	);
	assert.equal(
		renderMessage(serverRootT('en'), recurringSplitError('invalid_share')),
		'At least one share is not valid. Enter a valid amount or leave the field empty.',
	);
});

test('manual shares are read and written in the locale of the form', () => {
	const members = [{ id: 'a', name: 'A', active: true, color: null }];
	const input = {
		amountCents: 1250,
		splitMode: 'manual' as const,
		activeMembers: members,
		splitCandidates: members,
		manualSplits: { a: '12.50' },
		currency: 'EUR',
	};
	assert.deepEqual(buildRecurringSplits({ ...input, locale: 'en' }), [
		{ debtorMemberId: 'a', amountCents: 1250 },
	]);
	assert.deepEqual(buildRecurringSplits({ ...input, manualSplits: { a: '12,50' }, locale: 'de' }), [
		{ debtorMemberId: 'a', amountCents: 1250 },
	]);
	const initial = {
		description: 'x',
		category: 'other' as const,
		amountCents: 1250,
		currency: 'EUR',
		paidByMemberId: 'a',
		intervalMonths: 1,
		nextDueAt: '2026-01-01T00:00:00.000Z',
		splits: [{ debtorMemberId: 'a', amountCents: 1250 }],
	};
	assert.deepEqual(initialManualMap(initial, 'de'), { a: '12,50' });
	assert.deepEqual(initialManualMap(initial, 'en'), { a: '12.50' });
});

test('an equal split stays equal when somebody in it has moved out', () => {
	const people = (...active: string[]) =>
		['a', 'b', 'c', 'd'].map((id) => ({ id, name: id, color: null, active: active.includes(id) }));
	const stored = (...cents: number[]) => ({
		description: 'Rent',
		category: 'housing' as const,
		amountCents: cents.reduce((sum, share) => sum + share, 0),
		currency: 'EUR',
		paidByMemberId: 'a',
		intervalMonths: 1,
		nextDueAt: '2026-01-01T00:00:00.000Z',
		splits: cents.map((amountCents, index) => ({
			debtorMemberId: ['a', 'b', 'c'][index] ?? '',
			amountCents,
		})),
	});
	assert.equal(initialEqualParticipants(stored(334, 333, 333), people('a', 'b')), null);
	assert.deepEqual(initialEqualParticipants(stored(334, 333, 333), people('a', 'b', 'd')), [
		'a',
		'b',
	]);
	assert.equal(initialEqualParticipants(stored(500, 300, 200), people('a', 'b')), 'manual');
	assert.equal(initialEqualParticipants(stored(334, 333, 333), people('d')), 'manual');
});

function inputDateOffset(days: number): string {
	return todayInputValue(new Date(Date.now() + days * 86_400_000));
}

test('a first due date outside the server bounds is out of range and promises no back-bookings', () => {
	const today = todayInputValue();
	assert.deepEqual(recurringDueCheck(inputDateOffset(-400), undefined, today, 1, 'Europe/Berlin'), {
		outOfRange: true,
		missedBookings: 0,
	});
	assert.deepEqual(recurringDueCheck(inputDateOffset(3651), undefined, today, 1, 'Europe/Berlin'), {
		outOfRange: true,
		missedBookings: 0,
	});
});

test('a first due date in the past but within range announces its back-bookings', () => {
	const check = recurringDueCheck(
		inputDateOffset(-30),
		undefined,
		todayInputValue(),
		1,
		'Europe/Berlin',
	);
	assert.equal(check.outOfRange, false);
	assert.ok(check.missedBookings > 0);
});

test('an unchanged long-overdue date stays valid in edit mode', () => {
	const initialIso = new Date(Date.now() - 400 * 86_400_000).toISOString();
	const unchanged = dayKeyOf(new Date(initialIso), 'Europe/Berlin');
	assert.deepEqual(
		recurringDueCheck(unchanged, initialIso, todayInputValue(), 1, 'Europe/Berlin'),
		{
			outOfRange: false,
			missedBookings: 0,
		},
	);
	assert.equal(
		recurringDueCheck(inputDateOffset(-500), initialIso, todayInputValue(), 1, 'Europe/Berlin')
			.outOfRange,
		true,
	);
});

test('a template split by shares is built from the weights and reopens as shares', () => {
	const members = [
		{ id: 'a', name: 'A', active: true, color: null },
		{ id: 'b', name: 'B', active: true, color: null },
	];
	const built = buildRecurringSplits({
		amountCents: 1000,
		splitMode: 'shares',
		currency: 'EUR',
		locale: 'de',
		activeMembers: members,
		splitCandidates: members,
		manualSplits: { a: '2', b: '1' },
	});
	assert.deepEqual(built, [
		{ debtorMemberId: 'a', amountCents: 667, shares: 2 },
		{ debtorMemberId: 'b', amountCents: 333, shares: 1 },
	]);
	assert.equal(
		buildRecurringSplits({
			amountCents: 1000,
			splitMode: 'shares',
			currency: 'EUR',
			locale: 'de',
			activeMembers: members,
			splitCandidates: members,
			manualSplits: { a: '', b: '' },
		}),
		'invalid_weight',
	);
	const initial = {
		description: 'Rent',
		category: 'housing' as const,
		amountCents: 1000,
		currency: 'EUR',
		paidByMemberId: 'a',
		intervalMonths: 1,
		nextDueAt: '2026-01-01T00:00:00.000Z',
		splits: built as Exclude<typeof built, string>,
	};
	assert.deepEqual(initialManualMap(initial, 'de'), { a: '2', b: '1' });
});
