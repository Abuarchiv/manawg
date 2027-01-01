import assert from 'node:assert/strict';
import test from 'node:test';
import { nextRepeat } from './next-repeat';

const today = new Date('2026-03-31T10:00:00.000Z');
const due = (day: string, months: number) =>
	nextRepeat(day, months, 'Europe/Berlin', today).nextDueAt.slice(0, 10);

test('an expense repeats one interval after its day, and never today or earlier', () => {
	assert.equal(due('2026-03-31', 1), '2026-04-30');
	assert.equal(due('2026-03-12', 3), '2026-06-12');
	assert.equal(due('2026-01-31', 1), '2026-04-30');
	assert.equal(due('2026-02-28', 1), '2026-04-28');
	assert.equal(due('2025-03-31', 12), '2027-03-31');
});

test('the start day stays the anchor while the server accepts it', () => {
	assert.equal(
		nextRepeat('2026-01-31', 1, 'Europe/Berlin', today).anchorAt.slice(0, 10),
		'2026-01-31',
	);
	const old = nextRepeat('2023-01-31', 1, 'Europe/Berlin', today);
	assert.equal(old.anchorAt, old.nextDueAt);
});
