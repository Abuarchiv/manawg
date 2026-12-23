import assert from 'node:assert/strict';
import { test } from 'node:test';
import { stepsBack } from './chat-return';

const entries = (...paths: string[]) =>
	paths.map((path, index) => ({ index, url: `https://app.example${path}` }));

test('closing the chat goes back to the page it was opened from', () => {
	assert.equal(stepsBack(entries('/wg/ABC', '/wg/ABC/chat'), 1, '/wg/ABC'), 1);
});

test('entries of the chat itself are skipped', () => {
	const history = entries('/wg/ABC/expenses', '/wg/ABC/chat', '/wg/ABC/chat#message-1');
	assert.equal(stepsBack(history, 2, '/wg/ABC'), 2);
});

test('a chat opened directly, after the login or from another flat has no way back', () => {
	assert.equal(stepsBack(entries('/wg/ABC/chat'), 0, '/wg/ABC'), 0);
	assert.equal(stepsBack(entries('/login', '/wg/ABC/chat'), 1, '/wg/ABC'), 0);
	assert.equal(stepsBack(entries('/wg/XYZ', '/wg/ABC/chat'), 1, '/wg/ABC'), 0);
});
