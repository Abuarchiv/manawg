import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isTimeZone, storedTimeZone, timeZoneLabel } from './time-zone';
import { timeZoneSchema } from './time-zone-schema';

test('a renamed zone is stored by the name every device knows and shown by the current one', () => {
	for (const zone of ['Asia/Calcutta', 'Asia/Kolkata']) {
		assert.equal(timeZoneSchema.parse(zone), 'Asia/Calcutta');
		assert.equal(timeZoneLabel(zone), 'Asia/Kolkata');
	}
	assert.equal(storedTimeZone('America/New_York'), 'America/New_York');
	assert.equal(timeZoneLabel('America/New_York'), 'America/New York');
});

test('the list of a device names no zone twice', () => {
	const labels = Intl.supportedValuesOf('timeZone').map(storedTimeZone).map(timeZoneLabel);
	assert.equal(new Set(labels).size, labels.length);
	assert.ok(labels.map((label) => label.replaceAll(' ', '_')).every(isTimeZone));
});
