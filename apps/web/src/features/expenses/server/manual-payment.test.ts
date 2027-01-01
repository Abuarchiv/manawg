import assert from 'node:assert/strict';
import test, { mock } from 'node:test';
import type { DbTransaction } from '@/core/db/transaction';

// The database layer connects on import; the logic under test only needs table markers.
mock.module('server-only', { namedExports: {} });
mock.module('@/core/db', {
	namedExports: {
		auditEvents: {},
		expensePayments: {},
		wgMembers: {},
		expenseSplits: {},
		expenses: {},
		db: {},
	},
});
mock.module('@/core/db/transaction', {
	namedExports: {
		lockExpensePayments: async () => undefined,
		withTransaction: async () => undefined,
	},
});
mock.module('@/core/db/idempotent-write', { namedExports: { responseCodec: () => ({}) } });
const { manualPaymentSchema, recordCashPayment, voidCashPayment } = await import(
	'@/features/expenses/server/manual-payment'
);

const WG = '99999999-9999-4999-8999-999999999999';
const A = '11111111-1111-4111-8111-111111111111';
const B = '22222222-2222-4222-8222-222222222222';
const C = '33333333-3333-4333-8333-333333333333';
const members = [
	{ id: A, name: 'Anna', color: null },
	{ id: B, name: 'Ben', color: null },
	{ id: C, name: 'Cem', color: null },
];

/** A transaction whose selects answer from a queue, in the order recordCashPayment asks. */
function fakeTx(datasets: unknown[][]) {
	const inserted: Array<Record<string, unknown>> = [];
	const updated: Array<Record<string, unknown>> = [];
	let call = 0;
	const tx = {
		select: () => {
			const rows = datasets[call++] ?? [];
			const builder = Promise.resolve(rows) as unknown as Record<string, unknown>;
			for (const method of ['from', 'where', 'innerJoin', 'limit', 'for']) {
				builder[method] = () => builder;
			}
			return builder;
		},
		insert: () => ({
			values: (values: Record<string, unknown>) => {
				inserted.push(values);
				return { returning: async () => [{ id: 'payment-1' }] };
			},
		}),
		update: () => ({
			set: (values: Record<string, unknown>) => {
				updated.push(values);
				return { where: async () => undefined };
			},
		}),
	} as unknown as DbTransaction;
	return { tx, inserted, updated };
}

// Anna paid for Cem's share of 1000; Cem paid for Ben's share of 1000: "Ben owes Anna 1000" nets.
const chainedExpenses = [
	{ id: 'e1', paidByMemberId: A, currency: 'EUR', occurredAt: new Date('2026-09-01T10:00:00Z') },
	{ id: 'e2', paidByMemberId: C, currency: 'EUR', occurredAt: new Date('2026-09-02T10:00:00Z') },
];
const chainedSplits = [
	{ id: 's1', expenseId: 'e1', debtorMemberId: C, amountCents: 1000, settledAt: null },
	{ id: 's2', expenseId: 'e2', debtorMemberId: B, amountCents: 1000, settledAt: null },
];

function datasets(caller: unknown[]) {
	return [caller, members, chainedExpenses, chainedSplits, []];
}

const input = { fromMemberId: B, toMemberId: A, currency: 'EUR' as const, expectedNetCents: 1000 };

test('a netted debt is recorded as one completed manual payment for the whole net amount', async () => {
	const { tx, inserted } = fakeTx(datasets([{ id: B }]));
	const result = await recordCashPayment(tx, WG, B, input, 'Ben');
	assert.equal(result.status, 200);
	// The payment and the audit event that names its author are written together.
	assert.equal(inserted.length, 2);
	assert.equal(inserted[1]?.eventType, 'expense.debt.settled.manual');
	assert.equal(inserted[1]?.entityId, 'payment-1');
	assert.match(String(inserted[1]?.summary), /^Ben hat eine Zahlung/);
	assert.deepEqual(
		{ ...inserted[0], completedAt: undefined },
		{
			wgId: WG,
			fromMemberId: B,
			toMemberId: A,
			amountCents: 1000,
			currency: 'EUR',
			status: 'completed',
			completedAt: undefined,
		},
	);
	assert.ok(inserted[0]?.completedAt instanceof Date);
});

test('a part of the debt is recorded as paid and the rest stays open', async () => {
	const { tx, inserted } = fakeTx(datasets([{ id: B }]));
	const result = await recordCashPayment(tx, WG, B, { ...input, amountCents: 400 }, 'Ben');
	assert.equal(inserted[0]?.amountCents, 400);
	const body = result.body as { amountCents: number; remainingCents: number };
	assert.deepEqual([body.amountCents, body.remainingCents], [400, 600]);
	assert.equal(result.context?.kind === 'recorded' && result.context.amountCents, 400);
});

test('no more than the debt and no empty amount can be recorded', () => {
	const parse = (amountCents: number) =>
		manualPaymentSchema.safeParse({ ...input, amountCents }).success;
	assert.deepEqual(
		[parse(1000), parse(1), parse(1001), parse(0), parse(-5)],
		[true, true, false, false, false],
	);
});

test('a net amount that changed since the review records nothing', async () => {
	const { tx, inserted } = fakeTx(datasets([{ id: B }]));
	const result = await recordCashPayment(tx, WG, B, { ...input, expectedNetCents: 900 }, 'Ben');
	assert.equal(result.status, 409);
	assert.equal(result.context?.kind, 'changed');
	assert.equal(inserted.length, 0);
});

test('a debt that does not exist records nothing', async () => {
	const { tx, inserted } = fakeTx(datasets([{ id: A }]));
	const result = await recordCashPayment(
		tx,
		WG,
		A,
		{ ...input, fromMemberId: A, toMemberId: B },
		'Anna',
	);
	assert.equal(result.context?.kind, 'changed');
	assert.equal(inserted.length, 0);
});

test('a moved-out caller is refused', async () => {
	const { tx, inserted } = fakeTx(datasets([]));
	const result = await recordCashPayment(tx, WG, B, input, 'Ben');
	assert.equal(result.status, 401);
	assert.equal(result.context?.kind, 'member_deactivated');
	assert.equal(inserted.length, 0);
});

test('a moved-out counterparty can be paid in cash', async () => {
	const { tx, inserted } = fakeTx(datasets([{ id: B }]));
	const result = await recordCashPayment(tx, WG, B, input, 'Ben');
	assert.equal(result.status, 200);
	assert.equal(result.context?.kind, 'recorded');
	assert.equal(inserted.length, 2);
	assert.equal(inserted[0]?.toMemberId, A);
	assert.equal(inserted[1]?.eventType, 'expense.debt.settled.manual');
});

test('a member outside the WG is refused', async () => {
	const stranger = '44444444-4444-4444-8444-444444444444';
	const { tx, inserted } = fakeTx(datasets([{ id: B }]));
	const result = await recordCashPayment(tx, WG, B, { ...input, toMemberId: stranger }, 'Ben');
	assert.equal(result.context?.kind, 'member_not_in_wg');
	assert.equal(inserted.length, 0);
});

test('the request body is strict and needs a positive whole amount', () => {
	assert.equal(manualPaymentSchema.safeParse(input).success, true);
	assert.equal(manualPaymentSchema.safeParse({ ...input, expectedNetCents: 0 }).success, false);
	assert.equal(manualPaymentSchema.safeParse({ ...input, expectedNetCents: 10.5 }).success, false);
	assert.equal(manualPaymentSchema.safeParse({ ...input, extra: true }).success, false);
	assert.equal(manualPaymentSchema.safeParse({ ...input, fromMemberId: 'x' }).success, false);
});

const PAYMENT = '55555555-5555-4555-8555-555555555555';
const manualRow = { fromMemberId: B, toMemberId: A, amountCents: 1000, currency: 'EUR' };

/** Selects in the order voidCashPayment asks: caller, payment row. */
function voidDatasets(row: Record<string, unknown> | null, caller = [{ id: A }]) {
	return [caller, row ? [row] : []];
}

test('the receiving member voids a completed manual payment and the audit row names it', async () => {
	const { tx, inserted, updated } = fakeTx(voidDatasets({ ...manualRow, status: 'completed' }));
	const result = await voidCashPayment(tx, WG, A, PAYMENT, 'Anna');
	assert.equal(result.status, 200);
	assert.deepEqual(updated, [{ status: 'voided' }]);
	assert.equal(inserted.length, 1);
	assert.equal(inserted[0]?.eventType, 'expense.debt.settled.manual.voided');
	assert.equal(inserted[0]?.entityId, PAYMENT);
	assert.match(String(inserted[0]?.summary), /^Anna hat eine Zahlung über .* storniert\.$/);
	// The route tells the payer, the other side of the pair, that the debt is open again.
	assert.deepEqual(result.context, {
		kind: 'voided',
		otherMemberId: B,
		amountCents: 1000,
		currency: 'EUR',
	});
});

test('voiding is refused for outsiders, missing and voided payments', async () => {
	const cases = [
		['not_party', voidDatasets({ ...manualRow, status: 'completed' }, [{ id: C }]), C, 403],
		['not_found', voidDatasets(null), A, 404],
		['already_voided', voidDatasets({ ...manualRow, status: 'voided' }), A, 409],
		['member_deactivated', voidDatasets(null, []), A, 401],
	] as const;
	for (const [kind, data, caller, status] of cases) {
		const { tx, inserted, updated } = fakeTx(data.map((rows) => [...rows]));
		const result = await voidCashPayment(tx, WG, caller, PAYMENT, 'Caller');
		assert.equal(result.context?.kind, kind);
		assert.equal(result.status, status);
		assert.equal(inserted.length + updated.length, 0);
	}
});
