import assert from 'node:assert/strict';
import test from 'node:test';
import { isOutdated } from '~/lib/update-gate';

test('isOutdated compares versions as numbers and fails open', () => {
	assert.equal(isOutdated('1.9.0', '1.10.0'), true);
	assert.equal(isOutdated('1.10.0', '1.9.9'), false);
	assert.equal(isOutdated('1.0.0', '1.0.0'), false);
	assert.equal(isOutdated('1.0.0', undefined), false);
	assert.equal(isOutdated('1.0.0', 'garbage'), false);
	assert.equal(isOutdated('', '1.0.0'), false);
});
