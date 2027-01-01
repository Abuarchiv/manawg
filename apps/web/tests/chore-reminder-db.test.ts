import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { after, before, mock, test } from 'node:test';
import pg from 'pg';

// Which overdue chores the reminder cron still speaks about, read from real rows: on the due day
// and the day after, once more a week later, then never again. Opt-in: TEST_DATABASE_URL must name
// a disposable loopback database with all migrations applied (`pnpm test:db`).
const url = process.env.TEST_DATABASE_URL?.trim() ?? '';
const skip = url ? false : 'TEST_DATABASE_URL is not set';
if (url) {
	assert.ok(
		['localhost', '127.0.0.1', '[::1]'].includes(new URL(url).hostname),
		'TEST_DATABASE_URL must be a loopback database',
	);
	process.env.DATABASE_URL = url;
	process.env.POSTGRES_URL = url;
}

let delivered = true;
const reminded: string[] = [];
mock.module('@/core/infra/cron-auth', { namedExports: { requireCronSecret: () => null } });
mock.module('@/core/infra/observability', {
	namedExports: {
		withCronLogging: (_name: string, handler: unknown) => handler,
		logApiError: () => {},
		captureException: () => {},
	},
});
mock.module('@/core/notifications/notification-dispatch', {
	namedExports: {
		dispatchNotification: async (input: { payload: { title?: string; titles?: string[] } }) => {
			const titles = input.payload.titles ?? [input.payload.title ?? ''];
			if (delivered) reminded.push(...titles);
			return { sent: delivered ? 1 : 0, failures: [] };
		},
	},
});

const pool = new pg.Pool({ connectionString: url || undefined, max: 3 });
// Every run of the file gets its own WG and titles, so leftover rows never count.
const suffix = randomUUID().replaceAll('-', '').slice(0, 7);
let wgId = '';

async function insert(table: string, row: Record<string, unknown>): Promise<string> {
	const columns = Object.keys(row);
	const result = await pool.query(
		`INSERT INTO public.${table} (${columns.join(', ')})
		 VALUES (${columns.map((_, index) => `$${index + 1}`).join(', ')}) RETURNING *`,
		Object.values(row),
	);
	return result.rows[0]?.id ?? '';
}

async function member(name: string): Promise<string> {
	const id = await insert('wg_members', { wg_id: wgId, name, push_opt_in: true });
	await insert('push_subscriptions', {
		member_id: id,
		endpoint: `https://push.example.test/${name}-${suffix}`,
		p256dh: 'key',
		auth_key: 'auth',
	});
	return id;
}

let anna = '';

before(async () => {
	if (skip) return;
	wgId = await insert('wgs', { share_code: `C${suffix}`, name: `Chores ${suffix}` });
	anna = await member('Anna');
});

after(async () => {
	await pool.end();
});

/** Due at noon on 1 March 2027, weeks away from a DST change. */
async function chore(title: string, assignee: string | null): Promise<void> {
	await insert('chores', {
		wg_id: wgId,
		title: `${title} ${suffix}`,
		anchor_at: new Date('2027-03-01T11:00:00.000Z'),
		assigned_member_id: assignee,
		next_due_at: new Date('2027-03-01T11:00:00.000Z'),
	});
}

/** 08:00 Berlin time, `days` after the due day. */
const morning = (days: number) => Date.parse('2027-03-01T07:00:00.000Z') + days * 86_400_000;

/** One cron run; returns which of this file's chores it mentioned. */
async function run(t: { mock: typeof mock }, days: number, hoursLater = 0): Promise<string[]> {
	const { GET } = await import('../src/app/api/cron/chore-reminders/route.ts');
	t.mock.timers.setTime(morning(days) + hoursLater * 3_600_000);
	reminded.length = 0;
	await GET(new Request('https://example.test/api/cron/chore-reminders') as never);
	return reminded
		.filter((title) => title.endsWith(suffix))
		.map((title) => title.split(' ')[0] ?? '')
		.sort();
}

test('an overdue chore is mentioned once more a week later and then never', { skip }, async (t) => {
	await chore('Bad', anna);
	await chore('Flur', null);
	t.mock.timers.enable({ apis: ['Date'], now: morning(0) });
	const both = ['Bad', 'Flur'];

	assert.deepEqual(await run(t, 0), both, 'due day');
	assert.deepEqual(await run(t, 1), both, 'the day after');
	for (const days of [2, 3, 6]) assert.deepEqual(await run(t, days), [], `day ${days}`);
	delivered = false;
	assert.deepEqual(await run(t, 7), [], 'nothing arrives, so nothing is marked as sent');
	delivered = true;
	assert.deepEqual(await run(t, 8), both, 'the next run catches up');
	assert.deepEqual(await run(t, 8), [], 'a replay sends nothing twice');
	for (const days of [9, 14, 30]) assert.deepEqual(await run(t, days), [], `day ${days}`);
});

test('the week-later reminder goes out once and not to somebody away', { skip }, async (t) => {
	// Never reminded before, for example because push was off at the time.
	await chore('Kueche', anna);
	const ben = await member('Ben');
	await insert('member_absences', {
		wg_id: wgId,
		member_id: ben,
		start_date: new Date('2027-03-02T11:00:00.000Z'),
		end_date: new Date('2027-03-20T11:00:00.000Z'),
	});
	await chore('Muell', ben);
	t.mock.timers.enable({ apis: ['Date'], now: morning(7) });

	assert.deepEqual(await run(t, 7), ['Kueche']);
	assert.deepEqual(await run(t, 8), []);
});

test('quiet hours in the morning move a reminder to the run after it', { skip }, async (t) => {
	const late = await member('Cem');
	await pool.query(
		'UPDATE public.wg_members SET quiet_start_hour = 22, quiet_end_hour = 10 WHERE id = $1',
		[late],
	);
	const noQuiet = await member('Dana');
	await chore('Fenster', late);
	await chore('Treppe', noQuiet);
	await chore('Keller', null);
	t.mock.timers.enable({ apis: ['Date'], now: morning(0) });

	// The dispatch leaves out who has quiet hours; here nobody is reached in the morning.
	delivered = false;
	assert.deepEqual(await run(t, 0), []);
	delivered = true;
	assert.deepEqual(await run(t, 0, 8), ['Fenster'], 'only who had quiet hours');
	assert.deepEqual(await run(t, 0, 16), [], 'not at night');
});
