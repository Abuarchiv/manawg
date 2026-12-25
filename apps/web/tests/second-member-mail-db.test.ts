import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { after, before, mock, test } from 'node:test';
import pg from 'pg';

// Who learns by mail that a second person moved in, read from real rows: once per WG, only the
// other member, never somebody who gets push or opted out. Opt-in: TEST_DATABASE_URL must name a
// disposable loopback database with all migrations applied (`pnpm test:db`).
const url = process.env.TEST_DATABASE_URL?.trim() ?? '';
const skip = url ? false : 'TEST_DATABASE_URL is not set';
process.env.MEMBER_SESSION_SECRET = 'test-secret';
if (url) {
	assert.ok(
		['localhost', '127.0.0.1', '[::1]'].includes(new URL(url).hostname),
		'TEST_DATABASE_URL must be a loopback database',
	);
	process.env.DATABASE_URL = url;
	process.env.POSTGRES_URL = url;
}
// No allowlist and not production: every address passes and no provider is asked for.
process.env.STATEMENT_EMAIL_ALLOWLIST = '';
process.env.VERCEL_ENV = 'development';

mock.module('@/core/auth/auth-user-emails', {
	namedExports: {
		loadConfirmedEmails: async (ids: readonly string[]) => ({
			emails: new Map(ids.map((id) => [id, `${id}@example.org`])),
			locales: new Map(),
			unresolved: new Set(),
		}),
	},
});

const delivered: Array<{ to: string; subject: string; text: string }> = [];
const transport = await import('../src/core/mail/transport.ts');
mock.module('../src/core/mail/transport.ts', {
	namedExports: {
		...transport,
		createMailTransport: () => ({
			name: 'dry-run',
			sendBatch: async (mails: typeof delivered) => {
				delivered.push(...mails);
				return mails.map(() => ({ kind: 'sent', providerId: 'test' }));
			},
		}),
	},
});

const pool = new pg.Pool({ connectionString: url || undefined, max: 3 });
after(async () => {
	await pool.end();
});

async function insert(table: string, row: Record<string, unknown>): Promise<string> {
	const columns = Object.keys(row);
	const result = await pool.query(
		`INSERT INTO public.${table} (${columns.join(', ')})
		 VALUES (${columns.map((_, index) => `$${index + 1}`).join(', ')}) RETURNING *`,
		Object.values(row),
	);
	return result.rows[0]?.id ?? '';
}

let sendSecondMemberMail: typeof import('../src/core/mail/second-member.ts').sendSecondMemberMail;
before(async () => {
	if (url) ({ sendSecondMemberMail } = await import('../src/core/mail/second-member.ts'));
});

/** A WG with its creator (Mina) and the person who just joined (Leo). */
async function flat(mina: Record<string, unknown> = {}) {
	const id = await insert('wgs', {
		share_code: randomUUID().replaceAll('-', '').slice(0, 8),
		name: 'Altbau',
	});
	const account = randomUUID();
	const minaId = await insert('wg_members', {
		wg_id: id,
		name: 'Mina',
		auth_user_id: account,
		locale: 'en',
		...mina,
	});
	const leoId = await insert('wg_members', { wg_id: id, name: 'Leo', auth_user_id: randomUUID() });
	const join = async (joinerId = leoId, joinerName = 'Leo') => {
		delivered.length = 0;
		await sendSecondMemberMail({
			wg: { id, name: 'Altbau', shareCode: 'ABCD2345' },
			joinerId,
			joinerName,
		});
		return delivered.map((mail) => mail.to);
	};
	const subscribe = (memberId: string) =>
		insert('push_subscriptions', {
			member_id: memberId,
			endpoint: `https://push.example.test/${randomUUID()}`,
			p256dh: 'key',
			auth_key: 'auth',
		});
	return { id, minaId, leoId, to: `${account}@example.org`, join, subscribe };
}

test('the other member of a WG of two is told once, in their language', { skip }, async () => {
	const wg = await flat();
	assert.deepEqual(await wg.join(), [wg.to]);
	assert.equal(delivered[0]?.subject, 'Leo now lives with you in Altbau');
	assert.match(delivered[0]?.text ?? '', /\/wg\/ABCD2345/);
	assert.match(delivered[0]?.text ?? '', /\/api\/email\/unsubscribe\?t=/);
	assert.deepEqual(await wg.join(), [], 'once per WG');
});

test('push decides: a working subscription needs no mail', { skip }, async () => {
	const reached = await flat({ push_opt_in: true });
	await reached.subscribe(reached.minaId);
	// Somebody else's subscription says nothing about Mina.
	await reached.subscribe(reached.leoId);
	assert.deepEqual(await reached.join(), []);

	const switchedOff = await flat({ push_opt_in: false });
	await switchedOff.subscribe(switchedOff.minaId);
	assert.deepEqual(await switchedOff.join(), [switchedOff.to]);

	const noDevice = await flat({ push_opt_in: true });
	await noDevice.subscribe(noDevice.leoId);
	assert.deepEqual(await noDevice.join(), [noDevice.to]);
});

test('no mail after an opt-out or for a third member', { skip }, async () => {
	const optedOut = await flat({ notify_onboarding_email: false });
	assert.deepEqual(await optedOut.join(), []);

	const three = await flat();
	const kim = await insert('wg_members', {
		wg_id: three.id,
		name: 'Kim',
		auth_user_id: randomUUID(),
	});
	assert.deepEqual(await three.join(kim, 'Kim'), []);
});
