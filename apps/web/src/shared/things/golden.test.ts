import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { choreThing, eventThing, expenseThing, groceryThing } from './index';
import { postThing } from './post-thing';

/**
 * Golden master of the photo matching: every catalog suggestion and a few hundred real inputs in
 * German, English and Spanish, each with the chore, grocery, expense, event and post photo. Change
 * an entry only on purpose, together with the rule that changes it.
 */
const golden: Record<string, unknown> = JSON.parse(
	readFileSync(new URL('./golden.json', import.meta.url), 'utf8'),
);

test('every pinned input still gets the same photos', () => {
	const actual = Object.fromEntries(
		Object.keys(golden).map((input) => [
			input,
			[
				choreThing(input),
				groceryThing(input) ?? null,
				expenseThing(input),
				eventThing(input) ?? null,
				postThing(input) ?? null,
			],
		]),
	);
	assert.deepEqual(actual, golden);
});
