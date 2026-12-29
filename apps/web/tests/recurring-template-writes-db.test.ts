import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { after, test } from 'node:test';
import pg from 'pg';

// Edit, pause and delete of a recurring template against real rows: the compare-and-set lives in
// the UPDATE's WHERE clause, so a second tab working from an older snapshot is only proven here.
// Opt-in: TEST_DATABASE_URL must name a disposable loopback database (`pnpm test:db`).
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

const pool = new pg.Pool({ connectionString: url || undefined, max: 3 });
const q = async <T>(sql: string, params: unknown[] = []): Promise<T[]> =>
	(await pool.query(sql, params)).rows as T[];
const wgIds: string[] = [];

async function setup() {
	const suffix = randomUUID().replaceAll('-', '');
	const [wg] = await q<{ id: string }>(
		'INSERT INTO public.wgs (share_code, name) VALUES ($1, $2) RETURNING id',
		[suffix.slice(0, 8).toUpperCase(), `Template ${suffix}`],
	);
	const wgId = wg?.id ?? '';
	wgIds.push(wgId);
	const [anna] = await q<{ id: string }>(
		'INSERT INTO public.wg_members (wg_id, name) VALUES ($1, $2) RETURNING id',
		[wgId, `Anna ${suffix}`],
	);
	const memberId = anna?.id ?? '';
	const due = new Date(Date.now() + 10 * 86_400_000);
	const [row] = await q<{ id: string }>(
		`INSERT INTO public.recurring_expenses
		   (wg_id, created_by_member_id, paid_by_member_id, description, amount_cents, interval_months,
		    next_due_at, anchor_at, splits_json)
		 VALUES ($1, $2, $2, 'Miete', 500, 1, $3, $3, $4) RETURNING id`,
		[wgId, memberId, due, JSON.stringify([{ debtorMemberId: memberId, amountCents: 500 }])],
	);
	const id = row?.id ?? '';
	const caller = { wgId, timeZone: 'Europe/Berlin', member: { memberId, name: 'Anna' } };
	return { wgId, id, caller };
}

async function load(id: string) {
	const { db, recurringExpenses } = await import('../src/core/db/index.ts');
	const { eq } = await import('drizzle-orm');
	const [row] = await db.select().from(recurringExpenses).where(eq(recurringExpenses.id, id));
	assert.ok(row);
	return row;
}

const writes = () => import('../src/features/expenses/server/recurring-template-writes.ts');

const countAudit = async (wgId: string, eventType: string) =>
	(
		await q<{ n: number }>(
			'SELECT count(*)::int AS n FROM public.audit_events WHERE wg_id = $1 AND event_type = $2',
			[wgId, eventType],
		)
	)[0]?.n;

after(async () => {
	if (skip) return;
	if (wgIds.length) {
		await pool.query('DELETE FROM public.recurring_expenses WHERE wg_id = ANY($1)', [wgIds]);
		await pool.query('DELETE FROM public.wgs WHERE id = ANY($1)', [wgIds]);
	}
	await pool.end();
});

test('a second tab pausing from the old snapshot gets the paused template, not a conflict', {
	skip,
}, async () => {
	const { editRecurringTemplate } = await writes();
	const { wgId, id, caller } = await setup();
	const snapshot = await load(id);

	const first = await editRecurringTemplate(caller, snapshot, { id, paused: true });
	assert.equal(first.status, 200);
	const second = await editRecurringTemplate(caller, snapshot, { id, paused: true });
	assert.equal(second.status, 200);
	const body = (await second.json()) as { recurringExpense: { pausedAt: string | null } };
	assert.notEqual(body.recurringExpense.pausedAt, null);
	assert.equal(await countAudit(wgId, 'recurring.paused'), 1);

	// Resuming twice from the paused snapshot is idempotent the same way.
	const paused = await load(id);
	assert.equal((await editRecurringTemplate(caller, paused, { id, paused: false })).status, 200);
	const again = await editRecurringTemplate(caller, paused, { id, paused: false });
	assert.equal(again.status, 200);
	const resumed = (await again.json()) as { recurringExpense: { pausedAt: string | null } };
	assert.equal(resumed.recurringExpense.pausedAt, null);
	assert.equal(await countAudit(wgId, 'recurring.resumed'), 1);
});

test('resuming a template a member paused after its due time does not book the paused months', {
	skip,
}, async () => {
	const { editRecurringTemplate } = await writes();
	const { startOfBerlinDay } = await import('../src/core/utils/berlin-day.ts');
	const { id, caller } = await setup();
	// Due two months ago and not yet booked: the member pauses before the cron's next run.
	const due = new Date(Date.now() - 62 * 86_400_000);
	await q('UPDATE public.recurring_expenses SET next_due_at = $2, anchor_at = $2 WHERE id = $1', [
		id,
		due,
	]);
	const pausedRow = await load(id);
	assert.equal((await editRecurringTemplate(caller, pausedRow, { id, paused: true })).status, 200);
	const paused = await load(id);
	assert.equal(paused.pausedReason, null);
	assert.ok(paused.pausedAt && due <= paused.pausedAt);

	assert.equal((await editRecurringTemplate(caller, paused, { id, paused: false })).status, 200);
	const resumed = await load(id);
	assert.equal(resumed.pausedAt, null);
	assert.ok(resumed.nextDueAt >= startOfBerlinDay(new Date()), 'the paused months are skipped');
});

test('resuming a template the cron auto-paused before its noon due time keeps that charge', {
	skip,
}, async () => {
	const { editRecurringTemplate } = await writes();
	const { noonOf } = await import('../src/features/expenses/recurring-expenses.ts');
	const { id, caller } = await setup();
	// Due yesterday at Berlin noon; the 06:10 UTC run that day auto-paused it before noon.
	const due = noonOf(new Date(Date.now() - 86_400_000), 'Europe/Berlin');
	const pausedAt = new Date(due.getTime() - 4 * 3_600_000);
	await q(
		`UPDATE public.recurring_expenses
		   SET next_due_at = $2, anchor_at = $2, paused_at = $3, paused_reason = 'auto' WHERE id = $1`,
		[id, due, pausedAt],
	);
	const paused = await load(id);
	assert.equal((await editRecurringTemplate(caller, paused, { id, paused: false })).status, 200);
	const resumed = await load(id);
	assert.equal(resumed.pausedAt, null);
	assert.equal(resumed.nextDueAt.toISOString(), due.toISOString(), 'the unbooked charge stays due');
});

test('a due date moved through the API is stored at Berlin noon of its Berlin day', {
	skip,
}, async () => {
	const { editRecurringTemplate } = await writes();
	const { berlinDayKey, instantAtBerlinWallTime } = await import('../src/core/utils/berlin-day.ts');
	const { id, caller } = await setup();
	const target = new Date(Date.now() + 40 * 86_400_000);
	const day = berlinDayKey(target);
	const midnight = instantAtBerlinWallTime(day, 0);
	const noon = instantAtBerlinWallTime(day, 720);
	assert.ok(midnight && noon);

	const response = await editRecurringTemplate(caller, await load(id), {
		id,
		nextDueAt: midnight.toISOString(),
	});
	assert.equal(response.status, 200);
	const row = await load(id);
	assert.equal(row.nextDueAt.getTime(), noon.getTime());
	assert.equal(row.anchorAt.getTime(), noon.getTime());

	// Resending the stored date is no move: the anchor stays.
	const again = await editRecurringTemplate(caller, row, {
		id,
		nextDueAt: row.nextDueAt.toISOString(),
		description: 'Strom',
	});
	assert.equal(again.status, 200);
	assert.equal((await load(id)).anchorAt.getTime(), noon.getTime());
});

test('an edit from a snapshot another member already changed is a conflict', {
	skip,
}, async () => {
	const { editRecurringTemplate } = await writes();
	const { wgId, id, caller } = await setup();
	const snapshot = await load(id);

	assert.equal(
		(await editRecurringTemplate(caller, snapshot, { id, description: 'Strom' })).status,
		200,
	);
	const stale = await editRecurringTemplate(caller, snapshot, { id, description: 'Internet' });
	assert.equal(stale.status, 409);
	assert.equal((await load(id)).description, 'Strom');
	assert.equal(await countAudit(wgId, 'recurring.updated'), 1);

	// Saving the very value the other tab stored is no conflict.
	const same = await editRecurringTemplate(caller, snapshot, { id, description: 'Strom' });
	assert.equal(same.status, 200);
});

test('an amount change alone re-splits a template that keeps share weights', {
	skip,
}, async () => {
	const { editRecurringTemplate } = await writes();
	const { wgId, id, caller } = await setup();
	const [ben] = await q<{ id: string }>(
		'INSERT INTO public.wg_members (wg_id, name) VALUES ($1, $2) RETURNING id',
		[wgId, 'Ben'],
	);
	const anna = caller.member.memberId;
	const benId = ben?.id ?? '';
	await q(
		'UPDATE public.recurring_expenses SET amount_cents = 1000, splits_json = $2 WHERE id = $1',
		[
			id,
			JSON.stringify([
				{ debtorMemberId: anna, amountCents: 667, shares: 2 },
				{ debtorMemberId: benId, amountCents: 333, shares: 1 },
			]),
		],
	);

	const res = await editRecurringTemplate(caller, await load(id), { id, amountCents: 1100 });
	assert.equal(res.status, 200);
	const { parseRecurringSplits } = await import('../src/features/expenses/recurring-expenses.ts');
	assert.deepEqual(parseRecurringSplits((await load(id)).splitsJson), [
		{ debtorMemberId: anna, amountCents: 733, shares: 2 },
		{ debtorMemberId: benId, amountCents: 367, shares: 1 },
	]);
});

test('weights that disagree with the cents are refused; a weights-only stale edit conflicts', {
	skip,
}, async () => {
	const { editRecurringTemplate } = await writes();
	const { wgId, id, caller } = await setup();
	const [ben] = await q<{ id: string }>(
		'INSERT INTO public.wg_members (wg_id, name) VALUES ($1, $2) RETURNING id',
		[wgId, 'Ben'],
	);
	const anna = caller.member.memberId;
	const benId = ben?.id ?? '';
	await q(
		'UPDATE public.recurring_expenses SET amount_cents = 1000, splits_json = $2 WHERE id = $1',
		[
			id,
			JSON.stringify([
				{ debtorMemberId: anna, amountCents: 500 },
				{ debtorMemberId: benId, amountCents: 500 },
			]),
		],
	);
	const template = await load(id);

	const mismatch = await editRecurringTemplate(caller, template, {
		id,
		splits: [
			{ debtorMemberId: anna, amountCents: 700, shares: 1 },
			{ debtorMemberId: benId, amountCents: 300, shares: 1 },
		],
	});
	assert.equal(mismatch.status, 400);

	const staleWeightsOnly = await editRecurringTemplate(caller, template, {
		id,
		expectedUpdatedAt: new Date(template.updatedAt.getTime() - 1000).toISOString(),
		splits: [
			{ debtorMemberId: anna, amountCents: 500, shares: 1 },
			{ debtorMemberId: benId, amountCents: 500, shares: 1 },
		],
	});
	assert.equal(staleWeightsOnly.status, 409);
});

test('an amount change without weights still needs matching splits', {
	skip,
}, async () => {
	const { editRecurringTemplate } = await writes();
	const { id, caller } = await setup();
	const res = await editRecurringTemplate(caller, await load(id), { id, amountCents: 900 });
	assert.equal(res.status, 400);
});

test('deleting a template removes it once; a second delete is not found', {
	skip,
}, async () => {
	const { deleteRecurringTemplate } = await writes();
	const { wgId, id, caller } = await setup();

	assert.equal((await deleteRecurringTemplate(caller, id)).status, 200);
	assert.equal((await q('SELECT 1 FROM public.recurring_expenses WHERE id = $1', [id])).length, 0);
	assert.equal(await countAudit(wgId, 'recurring.deleted'), 1);
	assert.equal((await deleteRecurringTemplate(caller, id)).status, 404);

	// Another flat cannot reach the template by id.
	const other = await setup();
	assert.equal((await deleteRecurringTemplate(caller, other.id)).status, 404);
	assert.equal(
		(await q('SELECT 1 FROM public.recurring_expenses WHERE id = $1', [other.id])).length,
		1,
	);
});

test('the 0047 backfill classifies by the latest pause event, not any auto pause nearby', {
	skip,
}, async () => {
	const { wgId, id: autoOnly } = await setup();
	const insertEvent = (templateId: string, eventType: string, at: Date) =>
		q(
			`INSERT INTO public.audit_events (wg_id, event_type, entity_type, entity_id, summary, created_at)
			 VALUES ($1, $2, 'recurring_expense', $3, '', $4)`,
			[wgId, eventType, templateId, at],
		);
	const clone = async () =>
		(
			await q<{ id: string }>(
				`INSERT INTO public.recurring_expenses
				   (wg_id, created_by_member_id, paid_by_member_id, description, amount_cents,
				    interval_months, next_due_at, anchor_at, splits_json)
				 SELECT wg_id, created_by_member_id, paid_by_member_id, description, amount_cents,
				    interval_months, next_due_at, anchor_at, splits_json
				 FROM public.recurring_expenses WHERE id = $1 RETURNING id`,
				[autoOnly],
			)
		)[0]?.id ?? '';
	const manualAfterAuto = await clone();
	const manualOnly = await clone();
	const t0 = new Date('2026-12-01T10:00:00.000Z');
	const at = (seconds: number) => new Date(t0.getTime() + seconds * 1000);
	// Cron pauses at t0; a member resumes and pauses again 20 s later: the pause stands as manual.
	await insertEvent(autoOnly, 'recurring.auto_paused', at(0.5));
	await insertEvent(manualAfterAuto, 'recurring.auto_paused', at(0.5));
	await insertEvent(manualAfterAuto, 'recurring.resumed', at(10));
	await insertEvent(manualAfterAuto, 'recurring.paused', at(20.5));
	await insertEvent(manualOnly, 'recurring.paused', at(0.5));
	await q('UPDATE public.recurring_expenses SET paused_at = $2 WHERE id = $1', [autoOnly, at(0)]);
	await q('UPDATE public.recurring_expenses SET paused_at = $2 WHERE id = $1', [
		manualAfterAuto,
		at(20),
	]);
	await q('UPDATE public.recurring_expenses SET paused_at = $2 WHERE id = $1', [manualOnly, at(0)]);

	const statements = readFileSync(
		new URL('../drizzle/0047_recurring_paused_reason.sql', import.meta.url),
		'utf8',
	).split('--> statement-breakpoint');
	await q(statements[1] ?? '');

	const reasons = await q<{ id: string; paused_reason: string | null }>(
		'SELECT id, paused_reason FROM public.recurring_expenses WHERE id = ANY($1)',
		[[autoOnly, manualAfterAuto, manualOnly]],
	);
	const reasonOf = (id: string) => reasons.find((row) => row.id === id)?.paused_reason ?? null;
	assert.equal(reasonOf(autoOnly), 'auto');
	assert.equal(reasonOf(manualAfterAuto), null);
	assert.equal(reasonOf(manualOnly), null);
});
