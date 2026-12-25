import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readVerifiedUser } from './verified-user';

type Auth = Parameters<typeof readVerifiedUser>[0];

function auth(claims: Record<string, unknown>): Auth {
	return { getClaims: async () => ({ data: { claims }, error: null }) } as unknown as Auth;
}

test('an OAuth client token counts as a bearer token, never as a cookie session', async () => {
	const agent = auth({ sub: 'user-1', client_id: 'mcp-client' });
	assert.deepEqual(await readVerifiedUser(agent, 'header.payload.signature'), { id: 'user-1' });
	assert.equal(await readVerifiedUser(agent), null);
});

test('a browser session cookie still signs the user in', async () => {
	assert.deepEqual(await readVerifiedUser(auth({ sub: 'user-1' })), { id: 'user-1' });
});
