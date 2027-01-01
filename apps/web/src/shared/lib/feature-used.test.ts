import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { featureUsed } from './feature-used';

const wgRoutes = fileURLToPath(new URL('../../app/api/wg/[code]', import.meta.url));

/** Writes that are deliberately not a feature use. */
const UNCOUNTED = new Set([
	'PATCH ',
	'DELETE ',
	'POST chat/read',
	'POST chores/x/remind',
	'POST imports/preview',
	'POST invitations',
	'DELETE invites/x',
	'POST invites',
	'POST invites/current',
	'POST members',
	'PATCH members/x',
	'POST members/x/admin',
	'PATCH notifications',
	'POST notifications',
	'POST reminders',
	'POST reports',
	'POST shopping/trip',
]);

test('every write route under a WG is either counted or deliberately left out', () => {
	const unmapped: string[] = [];
	for (const file of readdirSync(wgRoutes, { recursive: true, encoding: 'utf8' })) {
		if (!file.endsWith('route.ts')) continue;
		const route = file.replace(/\/?route\.ts$/, '').replace(/\[\w+\]/g, 'x');
		const source = readFileSync(`${wgRoutes}/${file}`, 'utf8');
		for (const [, method] of source.matchAll(
			/^export (?:async function|const) (POST|PUT|PATCH|DELETE)\b/gm,
		)) {
			const key = `${method} ${route}`;
			const path = `/api/wg/code${route ? `/${route}` : ''}`;
			const counted = featureUsed(method as string, path, '{"title":"x"}') !== null;
			if (counted === UNCOUNTED.has(key)) unmapped.push(key);
		}
	}
	assert.deepEqual(unmapped, []);
});

test('the body decides where one request means two things', () => {
	const use = (method: string, path: string, body?: unknown) =>
		featureUsed(method, `/api/wg/code/${path}`, body && JSON.stringify(body));
	assert.deepEqual(use('POST', 'expenses/e/splits/s/settle', { settled: false }), {
		feature: 'settlement',
		action: 'delete',
	});
	assert.equal(use('PATCH', 'recurring-expenses', { id: 'r', expectedNextDueAt: 'd' }), null);
	assert.deepEqual(use('PATCH', 'recurring-expenses', { id: 'r', paused: true }), {
		feature: 'recurring',
		action: 'update',
	});
	assert.deepEqual(use('PATCH', 'shopping/i', { bought: true }), {
		feature: 'shopping',
		action: 'complete',
	});
	assert.deepEqual(use('POST', 'events/e/occurrence', { action: 'cancel' }), {
		feature: 'calendar',
		action: 'delete',
	});
	assert.deepEqual(use('DELETE', 'chat/messages/m/reactions?emoji=x'), {
		feature: 'chat',
		action: 'update',
	});
});

test('reads and everything outside a WG count as nothing', () => {
	assert.equal(featureUsed('GET', '/api/wg/code/expenses'), null);
	for (const path of ['/api/wg', '/api/account', '/api/auth/sign-in', '/api/upload/sign']) {
		assert.equal(featureUsed('POST', path), null, path);
	}
});
