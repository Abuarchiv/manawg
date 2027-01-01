import assert from 'node:assert/strict';
import { beforeEach, mock, test } from 'node:test';
import type { SQL } from 'drizzle-orm';
import { PgDialect } from 'drizzle-orm/pg-core';
import { NextRequest } from 'next/server';
import * as schema from '@/core/db/schema';
import { createMemoryLimiter } from '@/core/memory-rate-limit';

const wgId = '22222222-2222-4222-8222-222222222222';
const memberId = '33333333-3333-4333-8333-333333333333';
const entryId = '44444444-4444-4444-8444-444444444444';
const foreignId = '55555555-5555-4555-8555-555555555555';
const SUPPORT = 'support@example.test';

type Mail = { dedupeKey: string; to: string; mail: { text: string } };
const state = {
	result: 'sent',
	mails: [] as Mail[],
	limiter: createMemoryLimiter(5, 3600),
};

// Only the entry of this flat exists, so a query that forgets the flat finds nothing either.
const rowsFor = (where: SQL) => {
	const { params } = new PgDialect().sqlToQuery(where);
	return params.includes(entryId) && params.includes(wgId) ? [{ text: 'Rude <b>title</b>' }] : [];
};
mock.module('@/core/db', {
	namedExports: {
		...schema,
		db: {
			select: () => ({
				from: () => ({ where: (where: SQL) => ({ limit: async () => rowsFor(where) }) }),
			}),
		},
	},
});
mock.module('@/core/guards/require-wg-member', {
	namedExports: {
		requireWgMember: async () => ({
			ok: true,
			wg: { id: wgId, name: 'Haus', timeZone: 'Europe/Berlin' },
			member: { memberId, name: 'Mina' },
			authUserId: 'user-1',
		}),
	},
});
mock.module('@/core/rate-limit', {
	namedExports: {
		reportLimiter: {},
		checkRateLimit: (_limiter: unknown, key: string) => state.limiter.limit(key),
	},
});
mock.module('@/core/mail/send-mail', {
	namedExports: {
		sendMailSafely: async (input: Mail) => {
			state.mails.push(input);
			return state.result;
		},
	},
});
const supportMock = mock.module('@/shared/lib/support-mailto', {
	namedExports: { SUPPORT_EMAIL: SUPPORT },
});
const { POST } = await import('./route');
// The address is fixed when the module loads, so an instance without one is a second copy of the route.
supportMock.restore();
mock.module('@/shared/lib/support-mailto', { namedExports: { SUPPORT_EMAIL: '' } });
const secondCopy: string = './route?without-support';
const withoutSupport: { POST: typeof POST } = await import(secondCopy);

beforeEach(() => {
	state.result = 'sent';
	state.mails = [];
	state.limiter = createMemoryLimiter(5, 3600);
});

async function report(body: Record<string, unknown> = {}, post = POST) {
	const response = await post(
		new NextRequest('https://example.test/api/wg/MTE8PZAT/reports', {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify({ kind: 'expense', id: entryId, reason: 'Insult', ...body }),
		}),
		{ params: Promise.resolve({ code: 'MTE8PZAT' }) },
	);
	return { status: response.status, json: await response.json() };
}

test('a member reports an entry of the own flat with exactly one mail to the operator', async () => {
	assert.deepEqual(await report(), { status: 201, json: { reported: true } });
	assert.equal(state.mails.length, 1);
	assert.equal(state.mails[0]?.to, SUPPORT);
	for (const part of [wgId, memberId, 'expense', entryId, 'Rude <b>title</b>', 'Insult']) {
		assert.ok(state.mails[0]?.mail.text.includes(part), `the mail names ${part}`);
	}
});

test('an entry of another flat is not found and mails nobody', async () => {
	for (const kind of ['member', 'expense', 'chore', 'shopping', 'announcement', 'message']) {
		state.limiter = createMemoryLimiter(5, 3600);
		assert.equal((await report({ kind, id: foreignId })).status, 404, kind);
	}
	assert.equal(state.mails.length, 0);
});

test('a report that reached nobody is never answered as a success', async () => {
	const unavailable = {
		status: 503,
		json: { error: 'report_unavailable', code: 'report_unavailable' },
	};
	assert.deepEqual(await report({}, withoutSupport.POST), unavailable);
	assert.equal(state.mails.length, 0);
	for (const result of ['failed', 'deferred', 'duplicate', 'error']) {
		state.limiter = createMemoryLimiter(5, 3600);
		state.result = result;
		assert.deepEqual(await report(), unavailable, result);
	}
	state.limiter = createMemoryLimiter(5, 3600);
	state.result = 'unconfirmed';
	assert.equal((await report()).status, 201);
});

test('two reports of the same entry are two mails, the sixth in an hour is refused', async () => {
	for (let i = 0; i < 5; i += 1) assert.equal((await report()).status, 201);
	assert.equal(new Set(state.mails.map((mail) => mail.dedupeKey)).size, 5);
	assert.equal((await report()).status, 429);
	assert.equal(state.mails.length, 5);
});

test('unknown kinds, foreign ids and empty or long reasons are refused', async () => {
	for (const body of [
		{ kind: 'chat' },
		{ id: 'not-a-uuid' },
		{ reason: '   ' },
		{ reason: 'x'.repeat(501) },
	]) {
		assert.equal((await report(body)).status, 400, JSON.stringify(body).slice(0, 40));
	}
	assert.equal(state.mails.length, 0);
});
