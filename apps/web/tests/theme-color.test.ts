import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { STAGE_COLOR } from '../src/shared/lib/theme-color.ts';

test('the browser bar starts in the colour of the start page', () => {
	const css = readFileSync(new URL('../src/shared/globals.css', import.meta.url), 'utf8');
	const [light, dark] = [...css.matchAll(/--stage-top: (#[0-9a-f]+);/g)].map((match) => match[1]);
	assert.deepEqual({ light, dark }, STAGE_COLOR);
});
