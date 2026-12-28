import assert from 'node:assert/strict';
import test from 'node:test';
import { announcementPushTitle, postPushTitle } from './announcement-push-title';

test('the push title is one line and never ends in a broken emoji', () => {
	assert.ok(announcementPushTitle(`${'a'.repeat(119)}😀`).isWellFormed());
	assert.equal(announcementPushTitle('Putzplan\n\nneu  da'), 'Putzplan neu da');
	assert.equal(Array.from(announcementPushTitle('x'.repeat(500))).length, 120);
});

test('a pinned post keeps its text off the lock screen', () => {
	const content = 'WLAN\nPasswort: kastanie';
	assert.equal(postPushTitle({ content, pinnedAt: new Date() }), null);
	assert.equal(postPushTitle({ content, pinnedAt: null }), 'WLAN Passwort: kastanie');
});
