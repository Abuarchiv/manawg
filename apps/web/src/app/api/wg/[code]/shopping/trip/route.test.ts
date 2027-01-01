import assert from 'node:assert/strict';
import { mock, test } from 'node:test';

const wgId = '22222222-2222-4222-8222-222222222222';

let isMember = true;
let openItems = 3;
let activeMembers = 2;
let delivery = { sent: 1, warning: null as string | null };
/** Announcement rows, as the cooldown reads them. */
let announcements: { id: string; createdAt: number }[] = [];
let pushes: Record<string, unknown>[] = [];

const shoppingItems = { wgId: 'wgId', boughtAt: 'boughtAt' };
const wgMembers = { wgId: 'wgId', deactivatedAt: 'deactivatedAt' };
const auditEvents = {
	id: 'id',
	wgId: 'wgId',
	eventType: 'eventType',
	memberId: 'memberId',
	createdAt: 'createdAt',
};

const tx = {
	execute: async () => undefined,
	select: () => ({
		from: () => ({
			where: (conditions: unknown[]) => ({
				limit: async () => {
					const since = conditions.find(
						(part): part is ['gte', Date] => Array.isArray(part) && part[0] === 'gte',
					);
					assert.ok(since, 'the cooldown reads a time window');
					return announcements.filter((row) => row.createdAt >= since[1].getTime());
				},
			}),
		}),
	}),
	insert: () => ({
		values: () => ({
			returning: async () => {
				const row = { id: `a${announcements.length}`, createdAt: Date.now() };
				announcements.push(row);
				return [row];
			},
		}),
	}),
};

mock.module('server-only', { namedExports: {} });
mock.module('drizzle-orm', {
	namedExports: {
		and: (...parts: unknown[]) => parts,
		count: () => ['count'],
		eq: (column: unknown, value: unknown) => ['eq', column, value],
		gte: (_column: unknown, value: unknown) => ['gte', value],
		isNull: (column: unknown) => ['isNull', column],
		sql: () => ({}),
	},
});
mock.module('@/core/db', {
	namedExports: {
		auditEvents,
		shoppingItems,
		wgMembers,
		db: {
			select: () => ({
				from: (table: unknown) => ({
					where: async () => [{ total: table === shoppingItems ? openItems : activeMembers }],
				}),
			}),
			delete: () => ({
				where: async () => {
					announcements.pop();
				},
			}),
		},
	},
});
mock.module('@/core/db/transaction', {
	namedExports: { withTransaction: async (run: (t: typeof tx) => unknown) => run(tx) },
});
mock.module('@/core/audit-values', { namedExports: { auditValues: (input: unknown) => input } });
mock.module('@/core/guards/require-wg-member', {
	namedExports: {
		requireWgMember: async () =>
			isMember
				? {
						ok: true,
						wg: { id: wgId, timeZone: 'Europe/Berlin' },
						member: { memberId: 'me', name: 'Mina' },
					}
				: { ok: false, response: Response.json({ error: 'forbidden' }, { status: 403 }) },
	},
});
mock.module('@/core/infra/observability', {
	namedExports: { captureException: () => undefined, logApiError: () => undefined },
});
mock.module('@/core/notifications/notification-dispatch', {
	namedExports: {
		dispatchNotificationSafely: async (input: Record<string, unknown>) => {
			pushes.push(input);
			return delivery;
		},
	},
});
mock.module('@/core/rate-limit', {
	namedExports: { checkRateLimit: async () => ({ success: true }), wgWriteLimiter: {} },
});

const { POST } = await import('./route');

function setup() {
	isMember = true;
	openItems = 3;
	activeMembers = 2;
	delivery = { sent: 1, warning: null };
	announcements = [];
	pushes = [];
}

const post = () =>
	POST(
		new Request('https://example.invalid/x', { method: 'POST' }) as never,
		{ params: Promise.resolve({ code: 'MTE8PZAT' }) } as never,
	);

test('the others get one push with the number of open items', async () => {
	setup();
	const response = await post();
	assert.equal(response.status, 200);
	assert.deepEqual(await response.json(), { sent: 1, warning: null });
	assert.equal(pushes.length, 1);
	assert.deepEqual(pushes[0]?.payload, { actorName: 'Mina', count: 3 });
	assert.equal(pushes[0]?.excludeMemberId, 'me');
});

test('someone who is not a member sends nothing', async () => {
	setup();
	isMember = false;
	assert.equal((await post()).status, 403);
	assert.equal(pushes.length, 0);
});

test('an empty list sends nothing', async () => {
	setup();
	openItems = 0;
	const response = await post();
	assert.equal(response.status, 409);
	assert.equal((await response.json()).error, 'nothing_open');
	assert.equal(pushes.length, 0);
});

test('alone in the flat there is nobody to tell', async () => {
	setup();
	activeMembers = 1;
	const response = await post();
	assert.equal(response.status, 409);
	assert.equal((await response.json()).error, 'alone_in_flat');
	assert.equal(pushes.length, 0);
});

test('a second tap within two hours sends nothing, a later one does', async () => {
	setup();
	await post();
	const again = await post();
	assert.equal(again.status, 429);
	assert.equal((await again.json()).error, 'shopping_trip_cooldown');
	assert.equal(pushes.length, 1);
	for (const row of announcements) row.createdAt -= 2 * 60 * 60 * 1000 + 1;
	assert.equal((await post()).status, 200);
	assert.equal(pushes.length, 2);
});

test('a push that reaches nobody does not start the two hours', async () => {
	setup();
	delivery = { sent: 0, warning: null };
	assert.deepEqual(await (await post()).json(), { sent: 0, warning: null });
	assert.equal(announcements.length, 0);
});

test('after an unconfirmed delivery the two hours run', async () => {
	setup();
	delivery = { sent: 0, warning: 'notification_delivery_unknown' };
	await post();
	assert.equal((await post()).status, 429);
});
