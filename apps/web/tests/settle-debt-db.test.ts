import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { after, test } from 'node:test';
import { eq, inArray } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/node-postgres';
import pg from 'pg';
import * as schema from '../src/core/db/schema.ts';
import { generateShareCode } from '../src/core/utils/share-code.ts';

// Settling a debt pair against real rows. The route test fakes this function, so the guards that
// live in SQL (active caller, unsettled split with the reviewed amount) are only proven here.
// Opt-in: TEST_DATABASE_URL must name a disposable loopback database with all migrations applied.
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

const { loadSettlementSnapshot, SettlementChangedError, settleDebtPair } = await import(
	'../src/features/expenses/server/settle-debt.ts'
);
const { selectSettlementScope } = await import('../src/features/expenses/settlement-scope.ts');
const { recordCashPayment, voidCashPayment } = await import(
	'../src/features/expenses/server/manual-payment.ts'
);

const pool = new pg.Pool({ connectionString: url || undefined, max: 4 });
const database = drizzle(pool, { schema });
const wgIds: string[] = [];
after(async () => {
	if (wgIds.length > 0) await database.delete(schema.wgs).where(inArray(schema.wgs.id, wgIds));
	await pool.end();
});

/** A flat where the debtor owes the payer 500 cents of one 1000-cent expense. */
async function flatWithDebt() {
	const [wg] = await database
		.insert(schema.wgs)
		.values({ shareCode: generateShareCode(), name: `Settle ${randomUUID()}` })
		.returning({ id: schema.wgs.id });
	assert.ok(wg);
	wgIds.push(wg.id);
	const member = async (name: string) => {
		const [row] = await database
			.insert(schema.wgMembers)
			.values({ wgId: wg.id, name, authUserId: randomUUID() })
			.returning({ id: schema.wgMembers.id });
		assert.ok(row);
		return row.id;
	};
	const payer = await member('Payer');
	const debtor = await member('Debtor');
	const [expense] = await database
		.insert(schema.expenses)
		.values({ wgId: wg.id, paidByMemberId: payer, amountCents: 1000, description: 'Rent' })
		.returning({ id: schema.expenses.id });
	assert.ok(expense);
	const [, split] = await database
		.insert(schema.expenseSplits)
		.values([
			{ expenseId: expense.id, debtorMemberId: payer, amountCents: 500 },
			{ expenseId: expense.id, debtorMemberId: debtor, amountCents: 500 },
		])
		.returning({ id: schema.expenseSplits.id });
	assert.ok(split);
	return { wgId: wg.id, payer, debtor, splitId: split.id };
}

async function reviewedConfirmation(wgId: string, fromMemberId: string, toMemberId: string) {
	const snapshot = await loadSettlementSnapshot(database, wgId);
	const preview = selectSettlementScope(
		snapshot.expenses,
		snapshot.members,
		snapshot.payments,
		fromMemberId,
		toMemberId,
		'EUR',
	);
	return {
		fromMemberId,
		toMemberId,
		currency: 'EUR',
		expected: {
			currency: preview.currency,
			netCents: preview.netCents,
			settleableCents: preview.settleableCents,
			splits: preview.splits.map(({ id, amountCents, offset }) => ({ id, amountCents, offset })),
		},
	};
}

const settle = (wgId: string, callerId: string, confirmation: unknown) =>
	database.transaction((tx) => settleDebtPair(tx as never, wgId, callerId, confirmation as never));

const settledAt = async (splitId: string) =>
	(
		await database
			.select({ settledAt: schema.expenseSplits.settledAt })
			.from(schema.expenseSplits)
			.where(eq(schema.expenseSplits.id, splitId))
	)[0]?.settledAt ?? null;

test('a reviewed settlement marks the debtor share paid and answers the pair', {
	skip,
}, async () => {
	const flat = await flatWithDebt();
	const confirmation = await reviewedConfirmation(flat.wgId, flat.debtor, flat.payer);
	const outcome = await settle(flat.wgId, flat.debtor, confirmation);
	assert.equal(outcome.status, 200);
	assert.deepEqual(outcome.body, {
		settled: 1,
		settledIds: [flat.splitId],
		settledCents: 500,
		currency: 'EUR',
		remainingCents: 0,
		creditor: flat.payer,
		debtor: flat.debtor,
	});
	assert.ok(await settledAt(flat.splitId));
});

test('a flat without expenses or with an expense without shares loads an empty snapshot', {
	skip,
}, async () => {
	const flat = await flatWithDebt();
	await database.delete(schema.expenses).where(eq(schema.expenses.wgId, flat.wgId));
	const empty = await loadSettlementSnapshot(database, flat.wgId);
	assert.deepEqual(empty.expenses, []);
	assert.equal(empty.members.length, 2);

	const [expense] = await database
		.insert(schema.expenses)
		.values({ wgId: flat.wgId, paidByMemberId: flat.payer, amountCents: 300, description: 'Tea' })
		.returning({ id: schema.expenses.id });
	assert.ok(expense);
	const unshared = await loadSettlementSnapshot(database, flat.wgId);
	assert.deepEqual(
		unshared.expenses.map(({ id, splits }) => ({ id, splits })),
		[{ id: expense.id, splits: [] }],
	);
});

test('a review that no longer matches is refused and settles nothing', { skip }, async () => {
	const flat = await flatWithDebt();
	const confirmation = await reviewedConfirmation(flat.wgId, flat.debtor, flat.payer);
	const stale = { ...confirmation, expected: { ...confirmation.expected, netCents: 400 } };
	const outcome = await settle(flat.wgId, flat.debtor, stale);
	assert.equal(outcome.status, 409);
	assert.deepEqual(outcome.context, { kind: 'changed' });
	assert.equal(await settledAt(flat.splitId), null);
});

test('a moved-out caller or a member of another flat cannot settle', { skip }, async () => {
	const flat = await flatWithDebt();
	const other = await flatWithDebt();
	const confirmation = await reviewedConfirmation(flat.wgId, flat.debtor, flat.payer);
	await database
		.update(schema.wgMembers)
		.set({ deactivatedAt: new Date() })
		.where(eq(schema.wgMembers.id, flat.debtor));
	const movedOut = await settle(flat.wgId, flat.debtor, confirmation);
	assert.equal(movedOut.status, 401);
	assert.deepEqual(movedOut.context, { kind: 'member_deactivated' });

	for (const pair of [
		{ fromMemberId: other.debtor, toMemberId: flat.payer },
		{ fromMemberId: flat.payer, toMemberId: other.payer },
	]) {
		const outcome = await settle(flat.wgId, flat.payer, { ...confirmation, ...pair });
		assert.equal(outcome.status, 400);
		assert.deepEqual(outcome.context, { kind: 'member_not_in_wg' });
	}
	assert.equal(await settledAt(flat.splitId), null);
});

for (const [label, change] of [
	['settled', 'UPDATE expense_splits SET settled_at = now() WHERE id = $1'],
	['changed in amount', 'UPDATE expense_splits SET amount_cents = 400 WHERE id = $1'],
] as const) {
	test(`a share ${label} by someone else during the settlement aborts it`, { skip }, async () => {
		const flat = await flatWithDebt();
		const confirmation = await reviewedConfirmation(flat.wgId, flat.debtor, flat.payer);
		const other = await pool.connect();
		try {
			await other.query('BEGIN');
			await other.query('SELECT 1 FROM expense_splits WHERE id = $1 FOR UPDATE', [flat.splitId]);
			const settling = settle(flat.wgId, flat.debtor, confirmation);
			// The settlement reads the open share, then waits on the locked row.
			await new Promise((resolve) => setTimeout(resolve, 300));
			await other.query(change, [flat.splitId]);
			await other.query('COMMIT');
			await assert.rejects(settling, SettlementChangedError);
		} finally {
			other.release();
		}
	});
}

test('a debt that only exists through a third member settles nothing and says why', {
	skip,
}, async () => {
	const flat = await flatWithDebt();
	// The debtor owes the payer 500 directly; a third member who owes the debtor 500 makes the
	// simplified debt run from the third member to the payer without any split between them.
	const [third] = await database
		.insert(schema.wgMembers)
		.values({ wgId: flat.wgId, name: 'Third', authUserId: randomUUID() })
		.returning({ id: schema.wgMembers.id });
	assert.ok(third);
	const [expense] = await database
		.insert(schema.expenses)
		.values({ wgId: flat.wgId, paidByMemberId: flat.debtor, amountCents: 500, description: 'Gas' })
		.returning({ id: schema.expenses.id });
	assert.ok(expense);
	await database
		.insert(schema.expenseSplits)
		.values({ expenseId: expense.id, debtorMemberId: third.id, amountCents: 500 });
	const confirmation = await reviewedConfirmation(flat.wgId, third.id, flat.payer);
	assert.equal(confirmation.expected.netCents, 500);
	const outcome = await settle(flat.wgId, third.id, confirmation);
	assert.equal(outcome.status, 200);
	assert.deepEqual(outcome.body, {
		settled: 0,
		settledIds: [],
		settledCents: 0,
		currency: 'EUR',
		remainingCents: 500,
		creditor: flat.payer,
		debtor: third.id,
		reason: 'no_direct_splits',
	});
});

const record = (wgId: string, callerId: string, input: Record<string, unknown>) =>
	database.transaction((tx) =>
		recordCashPayment(
			tx as never,
			wgId,
			callerId,
			{ currency: 'EUR', ...input } as never,
			'Caller',
		),
	);
const voidPayment = (wgId: string, callerId: string, paymentId: string) =>
	database.transaction((tx) => voidCashPayment(tx as never, wgId, callerId, paymentId, 'Caller'));
const paymentStatus = async (paymentId: string) =>
	(
		await database
			.select({ status: schema.expensePayments.status })
			.from(schema.expensePayments)
			.where(eq(schema.expensePayments.id, paymentId))
	)[0]?.status;

test('a cash payment covers the reviewed net debt and only a party can void it', {
	skip,
}, async () => {
	const flat = await flatWithDebt();
	const pair = { fromMemberId: flat.debtor, toMemberId: flat.payer };
	assert.equal(
		(await record(flat.wgId, flat.debtor, { ...pair, expectedNetCents: 400 })).status,
		409,
	);
	const recorded = await record(flat.wgId, flat.debtor, { ...pair, expectedNetCents: 500 });
	assert.equal(recorded.status, 200);
	const { paymentId } = recorded.body as { paymentId: string };
	assert.equal(await paymentStatus(paymentId), 'completed');
	// Paid in full: a second payment for the same debt is refused.
	assert.equal(
		(await record(flat.wgId, flat.debtor, { ...pair, expectedNetCents: 500 })).status,
		409,
	);

	const [third] = await database
		.insert(schema.wgMembers)
		.values({ wgId: flat.wgId, name: 'Third', authUserId: randomUUID() })
		.returning({ id: schema.wgMembers.id });
	assert.ok(third);
	const notParty = await voidPayment(flat.wgId, third.id, paymentId);
	assert.equal(notParty.status, 403);
	const voided = await voidPayment(flat.wgId, flat.payer, paymentId);
	assert.equal(voided.status, 200);
	assert.deepEqual(voided.context, {
		kind: 'voided',
		otherMemberId: flat.debtor,
		amountCents: 500,
		currency: 'EUR',
	});
	assert.equal(await paymentStatus(paymentId), 'voided');
	assert.deepEqual((await voidPayment(flat.wgId, flat.payer, paymentId)).context, {
		kind: 'already_voided',
	});
});

test('a cash payment of another flat or by a moved-out member is not touched', {
	skip,
}, async () => {
	const flat = await flatWithDebt();
	const other = await flatWithDebt();
	const recorded = await record(other.wgId, other.debtor, {
		fromMemberId: other.debtor,
		toMemberId: other.payer,
		expectedNetCents: 500,
	});
	const { paymentId } = recorded.body as { paymentId: string };
	// The caller is a party by id only in the other flat; through this flat the payment does not exist.
	assert.deepEqual((await voidPayment(flat.wgId, flat.payer, paymentId)).context, {
		kind: 'not_found',
	});
	assert.equal(await paymentStatus(paymentId), 'completed');
	// A member of another flat can neither act here nor be named as a party.
	const pair = { fromMemberId: flat.debtor, toMemberId: flat.payer, expectedNetCents: 500 };
	assert.equal((await record(flat.wgId, other.debtor, pair)).status, 401);
	assert.equal(
		(await record(flat.wgId, flat.debtor, { ...pair, toMemberId: other.payer })).status,
		400,
	);

	await database
		.update(schema.wgMembers)
		.set({ deactivatedAt: new Date() })
		.where(eq(schema.wgMembers.id, other.payer));
	assert.equal((await voidPayment(other.wgId, other.payer, paymentId)).status, 401);
	const movedOut = await record(other.wgId, other.payer, {
		fromMemberId: other.debtor,
		toMemberId: other.payer,
		expectedNetCents: 500,
	});
	assert.equal(movedOut.status, 401);
	assert.equal(await paymentStatus(paymentId), 'completed');
});

test('the balance reads only completed payments of its own flat', { skip }, async () => {
	const { loadCompletedExpensePayments } = await import(
		'../src/features/expenses/server/expense-payments.ts'
	);
	const flat = await flatWithDebt();
	const other = await flatWithDebt();
	const pair = { fromMemberId: flat.debtor, toMemberId: flat.payer, expectedNetCents: 500 };
	const kept = (await record(flat.wgId, flat.debtor, pair)).body as { paymentId: string };
	await record(other.wgId, other.debtor, {
		fromMemberId: other.debtor,
		toMemberId: other.payer,
		expectedNetCents: 500,
	});

	const payments = await loadCompletedExpensePayments(flat.wgId, database as never);
	assert.equal(payments.length, 1);
	const [payment] = payments;
	assert.ok(payment);
	assert.equal(payment.id, kept.paymentId);
	assert.deepEqual(
		[payment.fromMemberId, payment.toMemberId, payment.amountCents, payment.currency],
		[flat.debtor, flat.payer, 500, 'EUR'],
	);
	assert.ok(payment.completedAt && !Number.isNaN(Date.parse(payment.completedAt)));

	await voidPayment(flat.wgId, flat.payer, kept.paymentId);
	assert.deepEqual(await loadCompletedExpensePayments(flat.wgId, database as never), []);
});
