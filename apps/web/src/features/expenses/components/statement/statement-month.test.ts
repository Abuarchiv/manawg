import assert from 'node:assert/strict';
import test from 'node:test';
import { statementMonths } from './statement-month';

const on = (occurredAt: string, currency = 'EUR') => ({ occurredAt, currency });

test('opens with the last finished month once the flat had expenses before this month', () => {
	assert.deepEqual(
		statementMonths([on('2026-12-03T10:00:00Z'), on('2026-09-14T10:00:00Z')], '2026-12'),
		{ first: '2026-09', initial: '2026-11' },
	);
	assert.deepEqual(statementMonths([on('2025-12-31T10:00:00Z')], '2026-01'), {
		first: '2025-12',
		initial: '2025-12',
	});
});

test('a flat without older expenses opens with this month', () => {
	const only = { first: '2026-12', initial: '2026-12' };
	assert.deepEqual(statementMonths([], '2026-12'), only);
	assert.deepEqual(statementMonths([on('2026-12-03T10:00:00Z')], '2026-12'), only);
	// Another currency is not part of a statement.
	assert.deepEqual(statementMonths([on('2026-10-03T10:00:00Z', 'USD')], '2026-12'), only);
});

test('months follow the clock in Berlin', () => {
	assert.equal(statementMonths([on('2026-10-31T23:30:00Z')], '2026-12').first, '2026-11');
});
