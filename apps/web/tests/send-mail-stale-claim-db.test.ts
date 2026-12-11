import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { after, before, test } from 'node:test';

// A `sending` ledger row older than the stale window is taken over, except for move-out mails over
// SMTP: SMTP has no idempotency key, so the unknown outcome may already be delivered. Opt-in:
// TEST_DATABASE_URL must name a disposable loopback database with all migrations applied.
const url = process.env.TEST_DATABASE_URL;
const skip = url ? false : 'TEST_DATABASE_URL is not set';
if (url) {
	assert.ok(
		['localhost', '127.0.0.1', '[::1]'].includes(new URL(url).hostname),
		'TEST_DATABASE_URL must be a loopback database',
	);
	process.env.POSTGRES_URL = url;
	process.env.DATABASE_URL = url;
}
delete process.env.STATEMENT_EMAIL_ALLOWLIST;

let core: typeof import('../src/core/db/index.ts');
let sendMail: typeof import('../src/core/mail/send-mail.ts').sendMail;
let sql: typeof import('drizzle-orm').sql;
const keys: string[] = [];

before(async () => {
	if (!url) return;
	core = await import('../src/core/db/index.ts');
	sendMail = (await import('../src/core/mail/send-mail.ts')).sendMail;
	sql = (await import('drizzle-orm')).sql;
});

after(async () => {
	if (!url) return;
	for (const key of keys)
		await core.db.execute(sql`delete from mail_log where dedupe_key = ${key}`);
});

const mail = { subject: 's', preheader: 'p', html: '<p>h</p>', text: 'h' };

async function staleClaim(kind: 'move_out' | 'reminder', name: 'smtp' | 'resend') {
	const dedupeKey = `${kind}:${randomUUID()}`;
	keys.push(dedupeKey);
	await core.db.execute(
		sql`insert into mail_log (kind, dedupe_key, status, created_at) values (${kind}, ${dedupeKey}, 'sending', now() - interval '20 minutes')`,
	);
	let sends = 0;
	const result = await sendMail(
		{ kind, dedupeKey, to: 'a@example.org', mail },
		{
			name,
			sendBatch: async (mails) => {
				sends += mails.length;
				return mails.map(() => ({ kind: 'sent' as const, providerId: 'p' }));
			},
		},
	);
	return { result, sends };
}

test('a stale in-flight move-out mail is not resent over SMTP', { skip }, async () => {
	assert.deepEqual(await staleClaim('move_out', 'smtp'), { result: 'duplicate', sends: 0 });
});

test('a stale in-flight move-out mail is retried under the provider idempotency key', {
	skip,
}, async () => {
	assert.deepEqual(await staleClaim('move_out', 'resend'), { result: 'sent', sends: 1 });
});

test('other mails over SMTP still take over a stale in-flight row', { skip }, async () => {
	assert.deepEqual(await staleClaim('reminder', 'smtp'), { result: 'sent', sends: 1 });
});
