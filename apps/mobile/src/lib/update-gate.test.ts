import assert from 'node:assert/strict';
import test from 'node:test';
import { isOlder } from '~/lib/update-gate';

test('isOlder compares versions as numbers and fails open', () => {
	assert.equal(isOlder('1.9.0', '1.10.0'), true);
	assert.equal(isOlder('1.10.0', '1.9.9'), false);
	assert.equal(isOlder('1.0.0', '1.0.0'), false);
	assert.equal(isOlder('1.0.0', undefined), false);
	assert.equal(isOlder('1.0.0', 'garbage'), false);
	assert.equal(isOlder('', '1.0.0'), false);
});
