import assert from 'node:assert/strict';
import { test } from 'node:test';
import { noteChecklist } from './note-checklist';

test('a checklist needs two lines with something on them', () => {
	assert.equal(noteChecklist(null), null);
	assert.equal(noteChecklist('Klo, Waschbecken\n  \n'), null);
	assert.deepEqual(noteChecklist('Klo\r\n\n  Waschbecken '), ['Klo', 'Waschbecken']);
});
