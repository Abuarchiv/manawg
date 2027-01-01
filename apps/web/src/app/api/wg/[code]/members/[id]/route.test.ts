import assert from 'node:assert/strict';
import { mock, test } from 'node:test';

const wgId = '22222222-2222-4222-8222-222222222222';
const actorId = '33333333-3333-4333-8333-333333333333';
const targetId = '44444444-4444-4444-8444-444444444444';

interface Target {
	id: string;
	name: string;
	role: string;
	deactivatedAt: Date | null;
}

const state = {
	actorRole: 'member',
	target: null as Target | null,
	activeCount: 1,
	updates: [] as Record<string, unknown>[],
	deletes: 0,
	revokedInvites: 0,
	releasedChores: 0,
	audits: [] as { eventType: string }[],
	moveOutMails: [] as { wgId: string; memberId: string }[],
	// GET (dialog hint): the target's account columns, the caller's admin right, mail state.
	account: { authUserId: 'auth-2' as string | null, notifyStatementEmail: true },
	callerIsAdmin: false,
	// Status of an earlier move-out mail in the ledger, or null when there is none.
	ledgerStatus: null as string | null,
	confirmedEmail: 'mira@example.org' as string | null,
	lookups: 0,
};

const wgMembers = {
	id: 'id',
	name: 'name',
	role: 'role',
	wgId: 'wgId',
	deactivatedAt: 'deactivatedAt',
};
const wgs = { id: 'id' };
const pushSubscriptions = { memberId: 'memberId' };
const mailLog = { id: 'id', dedupeKey: 'dedupeKey', status: 'status' };

// GET reads the target row, then the mail ledger; both are answered by table. The ledger answers
// the query's status condition, built by the `eq`/`ne` mocks below.
function ledgerMatches(condition: unknown): boolean {
	const status = state.ledgerStatus;
	if (status === null) return false;
	const parts = (Array.isArray(condition) ? condition : [condition]) as unknown[][];
	return parts.every(([op, column, value]) =>
		column !== 'status' ? true : op === 'eq' ? status === value : status !== value,
	);
}
const db = {
	select: () => ({
		from: (table: unknown) => ({
			where: (condition: unknown) => ({
				limit: async () =>
					table === mailLog
						? ledgerMatches(condition)
							? [{ id: 'log' }]
							: []
						: [{ ...state.target, ...state.account }],
			}),
		}),
	}),
};

const savepoint = {
	update: () => ({
		set: (values: Record<string, unknown>) => ({
			where: () => ({
				returning: async () => {
					state.updates.push(values);
					return [{ ...state.target, ...values }];
				},
			}),
		}),
	}),
};
const tx = {
	select: () => ({
		from: (table: unknown) => ({
			// Row locks answer with the rows; the plain count query is awaited directly.
			where: () =>
				Object.assign(Promise.resolve([{ active: state.activeCount }]), {
					for: async () => (table === wgMembers && state.target ? [state.target] : []),
				}),
		}),
	}),
	delete: () => ({
		where: async () => {
			state.deletes += 1;
		},
	}),
	update: () => ({
		set: () => ({
			where: async () => {
				state.revokedInvites += 1;
			},
		}),
	}),
	transaction: (work: (sp: typeof savepoint) => unknown) => work(savepoint),
};

mock.module('@/core/audit', {
	namedExports: { recordAuditEvent: async (e: { eventType: string }) => state.audits.push(e) },
});
mock.module('@/core/db', {
	namedExports: { db, mailLog, pushSubscriptions, wgInvites: {}, wgMembers, wgs },
});
mock.module('@/core/db/account-deletion', {
	namedExports: {
		lockActiveAccountMember: async () => ({ id: actorId, role: state.actorRole }),
	},
});
mock.module('@/core/db/member-departure', {
	namedExports: {
		releaseMemberChores: async () => {
			state.releasedChores += 1;
		},
	},
});
mock.module('@/core/db/member-names', {
	namedExports: {
		availableMemberName: async (_tx: unknown, _wgId: string, name: string) => `${name} 2`,
		releaseMemberName: async () => true,
	},
});
mock.module('@/core/guards/admin', {
	namedExports: { isWgAdmin: async () => state.callerIsAdmin },
});
mock.module('@/core/guards/api-auth', { namedExports: { UUID_PATTERN: /^[0-9a-f-]{36}$/i } });
mock.module('@/core/guards/require-wg-member', {
	namedExports: {
		requireWgMember: async () => ({
			ok: true,
			wg: { id: wgId, name: 'Kastanienallee', timeZone: 'Europe/Berlin' },
			member: { memberId: actorId, name: 'Ada' },
			authUserId: 'auth-1',
		}),
	},
});
mock.module('@/core/infra/observability', {
	namedExports: { captureException: () => undefined, logApiError: () => undefined },
});
mock.module('@/core/rate-limit', {
	namedExports: { checkRateLimit: async () => ({ success: true }), wgWriteLimiter: {} },
});
mock.module('@/core/auth/auth-user-emails', {
	namedExports: {
		loadConfirmedEmails: async () => {
			state.lookups += 1;
			return {
				emails: new Map(state.confirmedEmail ? [['auth-2', state.confirmedEmail]] : []),
				locales: new Map(),
				unresolved: new Set(),
			};
		},
	},
});
mock.module('@/features/expenses/server/member-open-balances', {
	namedExports: { loadMemberOpenBalances: async () => [] },
});
mock.module('@/features/expenses/server/move-out-mail', {
	namedExports: {
		sendMoveOutMail: async (input: { wgId: string; memberId: string }) => {
			state.moveOutMails.push(input);
		},
	},
});
mock.module('@/features/expenses/server/expense-payments', {
	namedExports: {
		withExpensePaymentLock: async (_id: string, fn: (tx: unknown) => unknown) => fn(tx),
	},
});
mock.module('drizzle-orm', {
	namedExports: {
		and: (...p: unknown[]) => p,
		count: () => 'count',
		eq: (...p: unknown[]) => ['eq', ...p],
		ne: (...p: unknown[]) => ['ne', ...p],
		isNull: (p: unknown) => p,
	},
});

const { GET, PATCH } = await import('./route');

function harness({
	actorRole = 'member',
	targetId: id = targetId,
	target = {},
	activeCount = 1,
}: {
	actorRole?: string;
	targetId?: string;
	target?: Partial<Target>;
	activeCount?: number;
} = {}) {
	state.actorRole = actorRole;
	state.target = { id, name: 'Mira', role: 'member', deactivatedAt: null, ...target };
	state.activeCount = activeCount;
	state.updates = [];
	state.deletes = 0;
	state.revokedInvites = 0;
	state.releasedChores = 0;
	state.audits = [];
	state.moveOutMails = [];
	state.account = { authUserId: 'auth-2', notifyStatementEmail: true };
	state.callerIsAdmin = false;
	state.ledgerStatus = null;
	state.confirmedEmail = 'mira@example.org';
	state.lookups = 0;
	delete process.env.STATEMENT_EMAIL_ALLOWLIST;
	const get = async () =>
		(await (
			await GET(
				new Request('https://example.invalid/x') as never,
				{ params: Promise.resolve({ code: 'MTE8PZAT', id }) } as never,
			)
		).json()) as { finalMail: boolean };
	const patch = (body: Record<string, unknown>) =>
		PATCH(
			new Request('https://example.invalid/x', {
				method: 'PATCH',
				body: JSON.stringify(body),
			}) as never,
			{ params: Promise.resolve({ code: 'MTE8PZAT', id }) } as never,
		);
	return { patch, get, state };
}

async function assertRefused(
	res: Response,
	status: number,
	error: string,
	s: typeof state,
): Promise<void> {
	assert.equal(res.status, status);
	assert.equal(((await res.json()) as { error: string }).error, error);
	assert.equal(s.updates.length, 0);
	assert.equal(s.deletes, 0);
	assert.equal(s.audits.length, 0);
}

test('a non-admin cannot move another member out', async () => {
	const { patch, state } = harness();
	await assertRefused(await patch({ active: false }), 403, 'not_owner', state);
});

test('a non-admin cannot rename another member', async () => {
	const { patch, state } = harness();
	await assertRefused(await patch({ name: 'Lena' }), 403, 'not_owner', state);
});

test('an admin cannot move an admin out', async () => {
	const { patch, state } = harness({ actorRole: 'admin', target: { role: 'admin' } });
	await assertRefused(await patch({ active: false }), 403, 'admin_required', state);
});

test('an admin moves a member out, which drops push subscriptions, chores and invitations', async () => {
	const { patch, state } = harness({ actorRole: 'admin' });
	const res = await patch({ active: false });
	assert.equal(res.status, 200);
	assert.equal(state.updates[0]?.pushOptIn, false);
	assert.ok(state.updates[0]?.deactivatedAt instanceof Date);
	assert.equal(state.deletes, 1);
	assert.equal(state.releasedChores, 1);
	assert.equal(state.revokedInvites, 1);
	assert.equal(state.audits[0]?.eventType, 'member.deactivated');
	assert.deepEqual(state.moveOutMails, [{ wgId, wgName: 'Kastanienallee', memberId: targetId }]);
});

test('a member renames themselves', async () => {
	const { patch, state } = harness({ targetId: actorId });
	const res = await patch({ name: 'Lena' });
	assert.equal(res.status, 200);
	assert.deepEqual(await res.json(), { member: { id: actorId, name: 'Lena', active: true } });
	assert.equal(state.audits[0]?.eventType, 'member.renamed');
});

test('a stale expectedName is refused with name_changed', async () => {
	const { patch, state } = harness({ targetId: actorId });
	await assertRefused(
		await patch({ name: 'Lena', expectedName: 'Old' }),
		409,
		'name_changed',
		state,
	);
});

test('a moved-out member cannot return into a full flat', async () => {
	const { patch, state } = harness({
		actorRole: 'admin',
		target: { deactivatedAt: new Date() },
		activeCount: 20,
	});
	await assertRefused(await patch({ active: true }), 409, 'member_limit_reached', state);
});

test('a moved-out member returns while the flat has room', async () => {
	const { patch, state } = harness({
		actorRole: 'admin',
		target: { deactivatedAt: new Date() },
		activeCount: 19,
	});
	const res = await patch({ active: true });
	assert.equal(res.status, 200);
	assert.equal(state.updates[0]?.deactivatedAt, null);
	assert.equal(state.audits[0]?.eventType, 'member.reactivated');
	assert.equal(state.moveOutMails.length, 0);
});

test('the dialog promises the final mail only when the sender would really attempt it', async () => {
	const { get, state } = harness({ actorRole: 'admin' });
	state.callerIsAdmin = true;
	assert.equal((await get()).finalMail, true);

	state.confirmedEmail = null;
	assert.equal((await get()).finalMail, false, 'no confirmed address');

	state.confirmedEmail = 'mira@example.org';
	process.env.STATEMENT_EMAIL_ALLOWLIST = 'someone-else@example.org';
	assert.equal((await get()).finalMail, false, 'address outside the allowlist');
	process.env.STATEMENT_EMAIL_ALLOWLIST = 'MIRA@example.org';
	assert.equal((await get()).finalMail, true, 'allowlisted address');
});

test('the dialog promises no final mail once one was sent or is still being sent', async () => {
	const { get, state } = harness({ actorRole: 'admin' });
	state.callerIsAdmin = true;
	state.ledgerStatus = 'sent';
	assert.equal((await get()).finalMail, false, 'already sent');
	state.ledgerStatus = 'sending';
	assert.equal((await get()).finalMail, false, 'outcome unknown, the sender will not retry');
	state.ledgerStatus = 'failed';
	assert.equal((await get()).finalMail, true, 'a failed attempt is retried');
});

test('the dialog hint looks up no account for a caller who is neither the member nor an admin', async () => {
	const { get, state } = harness();
	assert.equal((await get()).finalMail, false);
	assert.equal(state.lookups, 0);
});
