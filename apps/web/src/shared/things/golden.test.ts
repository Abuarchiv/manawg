import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { LOCALES, type Locale } from '../i18n/locale';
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

/** Inputs that another interface language than the pinned one reads differently, on purpose. */
const READ_DIFFERENTLY: Partial<Record<Locale, Record<string, unknown>>> = {
	es: { electricista: ['gloves', null, 'wrench', 'wrench', 'wrench'] },
	// French "pommes" are apples; `golden.json` pins the German fries.
	fr: { Pommes: ['apple', 'apple', 'apple', 'apple', 'apple'] },
};

test('every pinned input still gets the same photos in every interface language', () => {
	for (const ui of LOCALES) {
		const actual = Object.fromEntries(
			Object.keys(golden).map((input) => [
				input,
				[
					choreThing(input, ui),
					groceryThing(input, ui) ?? null,
					expenseThing(input, ui),
					eventThing(input, ui) ?? null,
					postThing(input, ui) ?? null,
				],
			]),
		);
		assert.deepEqual(actual, { ...golden, ...READ_DIFFERENTLY[ui] }, ui);
	}
});
