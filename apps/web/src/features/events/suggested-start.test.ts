import assert from 'node:assert/strict';
import test from 'node:test';
import { suggestedStart } from './suggested-start';

test('a new event never starts in the past and lands in the evening of any other day', () => {
	const at = (day: number, hour: number, minute = 0) => new Date(2026, 11, day, hour, minute);
	assert.deepEqual(suggestedStart(at(23, 0), at(23, 11, 20)), at(23, 12));
	assert.deepEqual(suggestedStart(at(23, 0), at(23, 2, 10)), at(23, 9));
	assert.deepEqual(suggestedStart(at(23, 0), at(23, 23, 5)), at(24, 19));
	assert.deepEqual(suggestedStart(at(27, 0), at(23, 2, 10)), at(27, 19));
	assert.deepEqual(suggestedStart(at(1, 0), at(23, 11)), at(1, 19));
});
