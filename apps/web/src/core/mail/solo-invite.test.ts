import assert from 'node:assert/strict';
import test, { mock } from 'node:test';
import { wgMembers, wgs } from '@/core/db/schema';
import type { SendMailInput, SendMailResult } from './send-mail';

// What the solo invite run hands to the mailer: the member's stored language, the WG link and the
// member's own unsubscribe link. Who is selected is covered against PostgreSQL in
// tests/solo-invite-db.test.ts.
process.env.MEMBER_SESSION_SECRET = 'test-secret';

let candidates: Record<string, unknown>[] = [];
const chain = {
	select: () => chain,
	from: () => chain,
	innerJoin: () => chain,
	where: () => chain,
	orderBy: () => chain,
	limit: async () => candidates,
};
mock.module('@/core/db', { namedExports: { db: chain, wgMembers, wgs } });
mock.module('@/core/auth/auth-user-emails', {
	namedExports: {
		loadConfirmedEmails: async (ids: readonly string[]) => ({
			// An account without a confirmed address has no entry.
			emails: new Map(ids.filter((id) => id !== 'user-9').map((id) => [id, `${id}@example.org`])),
			locales: new Map(),
			unresolved: new Set(),
		}),
	},
});
type Invite = {
	status: string;
	invite?: { id: string; token: string; expiresAt: Date };
	fresh?: boolean;
};
let invites: Record<string, Invite> = {};
mock.module('@/core/db/wg-invites', {
	namedExports: {
		currentSoloInvite: async (wgId: string) => invites[wgId] ?? { status: 'not_solo' },
	},
});
const audits: Record<string, unknown>[] = [];
mock.module('@/core/audit', {
	namedExports: {
		recordAuditEvent: async (input: Record<string, unknown>) => {
			audits.push(input);
		},
	},
});
const sent: SendMailInput[] = [];
let results: SendMailResult[] = [];
mock.module('./send-mail', {
	namedExports: {
		sendMailSafely: async (input: SendMailInput) => {
			sent.push(input);
			return results.shift() ?? 'sent';
		},
	},
});
const { APP_ORIGIN } = await import('./brand-mail');
const { unsubscribeUrl } = await import('./unsubscribe');
const { sendSoloInviteMails, sendSoloInviteFollowUpMails, sendSoloInviteReminders } = await import(
	'./solo-invite'
);

function row(n: number, locale: string | null) {
	return {
		wgId: `wg-${n}`,
		wgName: `Flat ${n}`,
		shareCode: `CODE${n}`,
		memberId: `00000000-0000-4000-8000-00000000000${n}`,
		authUserId: `user-${n}`,
		memberName: `Admin ${n}`,
		locale,
	};
}

test('each admin gets the reminder in their stored language, with their links', async () => {
	candidates = [row(1, 'de'), row(2, 'en'), row(3, 'es'), row(4, 'fr'), row(5, null)];
	sent.length = 0;
	const run = await sendSoloInviteMails();
	assert.deepEqual(run, { candidates: 5, sent: 5, skipped: 0, failed: 0, deferred: 0 });
	assert.deepEqual(
		sent.map((input) => input.mail.subject),
		[
			'Noch allein in Flat 1',
			'Still on your own in Flat 2',
			'Aún no hay nadie más en Flat 3',
			// An unknown or missing language falls back to the default (German).
			'Noch allein in Flat 4',
			'Noch allein in Flat 5',
		],
	);
	for (const [index, input] of sent.entries()) {
		const candidate = candidates[index] as ReturnType<typeof row>;
		const unsubscribe = unsubscribeUrl(candidate.memberId, 'onboarding');
		assert.equal(input.to, `${candidate.authUserId}@example.org`);
		assert.equal(input.dedupeKey, `solo_invite:${candidate.wgId}`);
		assert.equal(input.unsubscribeUrl, unsubscribe);
		for (const body of [input.mail.text, input.mail.html]) {
			assert.ok(body.includes(`${APP_ORIGIN}/wg/${candidate.shareCode}`), 'joining link');
			assert.ok(body.includes(unsubscribe), 'unsubscribe link in the body');
		}
	}
});

test('a quota stop sends nothing more and counts the rest as deferred', async () => {
	candidates = [row(1, 'de'), row(2, 'de'), row(3, 'de'), row(4, 'de')];
	sent.length = 0;
	results = ['sent', 'deferred'];
	const run = await sendSoloInviteMails();
	assert.deepEqual(run, { candidates: 4, sent: 1, skipped: 0, failed: 0, deferred: 3 });
	assert.equal(sent.length, 2, 'no mail is attempted after the provider asked to wait');
});

const inDays = (days: number) => new Date(Date.now() + days * 86_400_000 - 60_000);

test('the last reminder carries a working invite link, its WhatsApp share and its own key', async () => {
	candidates = [row(1, 'de'), row(2, 'en'), row(3, 'es')];
	invites = {
		'wg-1': {
			status: 'ok',
			invite: { id: 'i1', token: 'tok1', expiresAt: inDays(14) },
			fresh: true,
		},
		'wg-2': {
			status: 'ok',
			invite: { id: 'i2', token: 'tok2', expiresAt: inDays(3) },
			fresh: false,
		},
		// A flatmate joined between selection and sending: nothing to invite to.
		'wg-3': { status: 'not_solo' },
	};
	sent.length = 0;
	audits.length = 0;
	results = [];
	const run = await sendSoloInviteFollowUpMails();
	assert.deepEqual(run, { candidates: 3, sent: 2, skipped: 1, failed: 0, deferred: 0 });
	assert.deepEqual(
		sent.map((input) => [input.kind, input.dedupeKey]),
		[
			['solo_invite_followup', 'solo_invite_followup:wg-1'],
			['solo_invite_followup', 'solo_invite_followup:wg-2'],
		],
	);
	for (const [index, input] of sent.entries()) {
		const candidate = candidates[index] as ReturnType<typeof row>;
		const inviteUrl = `${APP_ORIGIN}/invite/tok${index + 1}`;
		const unsubscribe = unsubscribeUrl(candidate.memberId, 'onboarding');
		assert.equal(input.unsubscribeUrl, unsubscribe);
		const whatsapp = input.mail.html.match(/href="(https:\/\/wa\.me\/\?text=[^"]+)"/)?.[1];
		assert.ok(whatsapp, 'WhatsApp button');
		const message = new URL(whatsapp.replaceAll('&amp;', '&')).searchParams.get('text') ?? '';
		assert.ok(message.includes(inviteUrl), 'the prefilled text carries the invite link');
		assert.ok(message.includes(candidate.wgName));
		for (const body of [input.mail.text, input.mail.html]) {
			assert.ok(body.includes(inviteUrl), 'invite link');
			assert.ok(body.includes(`${APP_ORIGIN}/wg/${candidate.shareCode}`), 'button into the app');
			assert.ok(body.includes(unsubscribe), 'unsubscribe link');
		}
	}
	assert.ok(sent[1]?.mail.text.includes('3'), 'a reused link promises the days it has left');
	assert.deepEqual(
		audits.map((audit) => [audit.wgId, audit.eventType, audit.metadata]),
		[['wg-1', 'wg.invite_created', { inviteId: 'i1' }]],
		'only a freshly created link is logged',
	);
});

test('a WG at its invitation limit gets no last reminder without a link', async () => {
	candidates = [row(1, 'de')];
	invites = { 'wg-1': { status: 'limit_reached' } };
	sent.length = 0;
	const run = await sendSoloInviteFollowUpMails();
	assert.deepEqual(run, { candidates: 1, sent: 0, skipped: 1, failed: 0, deferred: 0 });
	assert.equal(sent.length, 0);
});

test('the cron runs the first reminder, then the last one, and reports both', async () => {
	candidates = [row(1, 'de')];
	invites = {
		'wg-1': {
			status: 'ok',
			invite: { id: 'i1', token: 'tok1', expiresAt: inDays(14) },
			fresh: false,
		},
	};
	sent.length = 0;
	results = [];
	const run = await sendSoloInviteReminders();
	assert.deepEqual(run, {
		candidates: 1,
		sent: 1,
		skipped: 0,
		failed: 0,
		deferred: 0,
		followUp: { candidates: 1, sent: 1, skipped: 0, failed: 0, deferred: 0 },
	});
	assert.deepEqual(
		sent.map((input) => input.kind),
		['solo_invite', 'solo_invite_followup'],
	);
});

test('no confirmed address skips the admin, and a spent budget defers the rest', async () => {
	candidates = [row(9, 'de'), row(1, 'de')];
	sent.length = 0;
	results = [];
	assert.deepEqual(await sendSoloInviteMails(), {
		candidates: 2,
		sent: 1,
		skipped: 1,
		failed: 0,
		deferred: 0,
	});
	assert.deepEqual(await sendSoloInviteMails(-1), {
		candidates: 2,
		sent: 0,
		skipped: 0,
		failed: 0,
		deferred: 2,
	});
});
