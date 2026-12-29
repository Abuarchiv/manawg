import assert from 'node:assert/strict';
import { mock, test } from 'node:test';
import { TransactionAbort } from '@/core/db/transaction-abort';
import { dayKeyOf } from '@/core/utils/flat-day';
import type { ParsedExpense } from '../import-parsers';

const wgId = '22222222-2222-4222-8222-222222222222';
const memberId = '33333333-3333-4333-8333-333333333333';
const bobId = '44444444-4444-4444-8444-444444444444';
const charlieId = '55555555-5555-4555-8555-555555555555';
const expenseFields = {
	wgId: 'expenses.wgId',
	paidByMemberId: 'expenses.paidByMemberId',
	description: 'expenses.description',
	amountCents: 'expenses.amountCents',
	currency: 'expenses.currency',
	occurredAt: 'expenses.occurredAt',
	importDuplicateKey: 'expenses.importDuplicateKey',
};

const expenseImports = { id: 'expenseImports.id' };
const expenseSplits = {};
const wgMembers = { id: 'wgMembers.id' };
const expenses = expenseFields;

// Each runCommit installs its own fake database and transaction here; the mocked modules below
// delegate to whatever is current.
let current: { db: unknown; tx: unknown } = { db: null, tx: null };

const announced = { audit: 0, dispatch: 0 };

mock.module('@/core/audit', {
	namedExports: {
		recordAuditEvent: async () => {
			announced.audit += 1;
		},
	},
});
mock.module('@/core/db', {
	namedExports: {
		db: {
			select: (...args: unknown[]) =>
				(current.db as { select: (...a: unknown[]) => unknown }).select(...args),
		},
		expenseImports,
		expenseSplits,
		expenses,
		idempotencyResponses: {},
		wgMembers,
	},
});
mock.module('@/core/db/transaction', {
	namedExports: {
		TransactionAbort,
		withTransaction: () => assert.fail('the import opens its own transaction'),
	},
});
// The import runs without an Idempotency-Key, so the real withIdempotentWrite never reaches the
// response store behind these.
mock.module('@/core/idempotency-store', {
	namedExports: { claimResponseSlot: async () => true, getCachedResponse: async () => null },
});
mock.module('@/core/infra/observability', { namedExports: { logApiError: () => undefined } });
mock.module('@/core/notifications/notification-dispatch', {
	namedExports: {
		dispatchNotificationSafely: async () => {
			announced.dispatch += 1;
			return { warning: null };
		},
	},
});
mock.module('@/core/utils/money', { namedExports: { formatMoney: () => '12,00 €' } });
mock.module('@/features/expenses/server/expense-payments', {
	namedExports: {
		withExpensePaymentLock: async (_id: string, operation: (tx: unknown) => unknown) =>
			operation(current.tx),
	},
});
mock.module('drizzle-orm', {
	namedExports: {
		and: (...conditions: unknown[]) => conditions,
		eq: (field: unknown, value: unknown) => ({ field, value }),
		inArray: (field: unknown, values: unknown) => ({ field, values }),
		isNull: (field: unknown) => ({ field, isNull: true }),
		sql: (parts: unknown, ...values: unknown[]) => ({ parts, values }),
	},
});

const { commitImport } = await import('./import-commit');

type ExistingExpense = Record<string, unknown>;
type Row = Record<string, unknown>;

function runCommit(
	existingExpenses: ExistingExpense[],
	{
		rows,
		mapping,
		mayRecordForOthers = false,
		timeZone = 'Europe/Berlin',
	}: {
		rows?: ParsedExpense[];
		mapping?: Record<string, string>;
		mayRecordForOthers?: boolean;
		timeZone?: string;
	} = {},
) {
	const state = { inserted: [] as Row[], splits: [] as unknown[] };
	const memberRows = () => Object.values(mapping ?? { Alice: memberId }).map((id) => ({ id }));
	const tx = {
		select(fields: Record<string, unknown>) {
			let table: unknown;
			const query = {
				from(selectedTable: unknown) {
					table = selectedTable;
					return query;
				},
				where: async () => {
					if (table === wgMembers) return memberRows();
					assert.equal(table, expenses);
					return existingExpenses.map((row) =>
						Object.fromEntries(
							Object.entries(fields).map(([key, field]) => [
								key,
								Object.values(expenseFields).includes(field as string) ? row[key] : undefined,
							]),
						),
					);
				},
			};
			return query;
		},
		insert(table: unknown) {
			return {
				values(value: Row & Row[]) {
					if (table === expenseImports) {
						return { returning: async () => [{ id: 'import-1' }] };
					}
					if (table === expenses) {
						const insert = {
							onConflictDoNothing: () => insert,
							returning: async () => {
								const row = { ...value, id: `expense-${state.inserted.length + 1}` };
								state.inserted.push(row);
								return [{ id: row.id }];
							},
						};
						return insert;
					}
					assert.equal(table, expenseSplits);
					state.splits.push(...value);
					return Promise.resolve();
				},
			};
		},
		update(table: unknown) {
			assert.equal(table, expenseImports);
			return { set: () => ({ where: async () => [] }) };
		},
	};
	const db = {
		select: () => ({
			from: (table: unknown) => {
				assert.equal(table, wgMembers);
				return {
					where: async () => memberRows(),
				};
			},
		}),
	};
	current = { db, tx };
	return {
		state,
		commit: async () => {
			const input = {
				wg: { id: wgId, name: 'WG', shareCode: 'MTE8PZAT', timeZone },
				source: 'manual' as const,
				importedByMemberId: memberId,
				importedByName: 'Alice',
				mayRecordForOthers,
				expenses: (
					rows ?? [
						{
							date: '2025-01-15',
							description: 'Dinner',
							amountCents: 1200,
							currency: 'EUR',
							paidByName: 'Alice',
							splits: [{ memberName: 'Alice', amountCents: 1200 }],
							warnings: [],
						},
					]
				).map((parsed) => ({ skip: false, parsed })),
				mapping: mapping ?? { Alice: memberId },
				skipDuplicates: true,
				rawPayloadHash: 'payload-hash',
				ui: 'de' as const,
			};
			const outcome = await commitImport({ scope: 'import-commit', key: null }, async () => ({
				input,
			}));
			assert.ok(outcome.kind !== 'stopped');
			return outcome.result;
		},
	};
}

test('duplicate checks distinguish currencies and keep the legacy EUR import key', async () => {
	const existing = (currency: string) => ({
		wgId,
		paidByMemberId: memberId,
		description: 'Dinner',
		amountCents: 1200,
		currency,
		occurredAt: new Date('2025-01-15T12:00:00.000Z'),
	});

	const differentCurrency = runCommit([existing('USD')]);
	const inserted = await differentCurrency.commit();
	assert.deepEqual([inserted.inserted, inserted.skipped], [1, 0]);
	assert.equal(
		differentCurrency.state.inserted[0]?.importDuplicateKey,
		'2025-01-15|dinner|1200|33333333-3333-4333-8333-333333333333',
	);

	const sameCurrency = runCommit([existing('EUR')]);
	const skipped = await sameCurrency.commit();
	assert.deepEqual([skipped.inserted, skipped.skipped], [0, 1]);
});

test('an imported row is stored under the category its words name', async () => {
	const run = runCommit([], { rows: [{ ...coffee, description: 'Miete März' }] });
	await run.commit();
	assert.equal(run.state.inserted[0]?.category, 'housing');
});

test('an import that inserts nothing is not announced to the WG', async () => {
	const duplicate = {
		wgId,
		paidByMemberId: memberId,
		description: 'Dinner',
		amountCents: 1200,
		currency: 'EUR',
		occurredAt: new Date('2025-01-15T12:00:00.000Z'),
	};
	announced.audit = announced.dispatch = 0;
	const none = await runCommit([duplicate]).commit();
	assert.deepEqual([none.inserted, none.skipped], [0, 1]);
	assert.deepEqual(announced, { audit: 0, dispatch: 0 });

	const some = await runCommit([]).commit();
	assert.equal(some.inserted, 1);
	assert.deepEqual(announced, { audit: 1, dispatch: 1 });
});

const coffee: ParsedExpense = {
	date: '2025-03-01',
	description: 'Kaffee',
	amountCents: 300,
	currency: 'EUR',
	paidByName: 'Alice',
	splits: [{ memberName: 'Alice', amountCents: 300 }],
	warnings: [],
};
const existingCoffee = {
	wgId,
	paidByMemberId: memberId,
	description: 'Kaffee',
	amountCents: 300,
	currency: 'EUR',
	occurredAt: new Date('2025-03-01T12:00:00.000Z'),
};

test('identical purchases inside one file are all imported with distinct keys', async () => {
	const run = runCommit([], { rows: [coffee, coffee] });
	const result = await run.commit();
	assert.deepEqual([result.inserted, result.skipped], [2, 0]);
	const baseKey = '2025-03-01|kaffee|300|33333333-3333-4333-8333-333333333333';
	assert.deepEqual(
		run.state.inserted.map((row) => row.importDuplicateKey),
		[baseKey, `${baseKey}|#2`],
	);
});

test('re-importing a file only skips the copies the WG already holds', async () => {
	const full = await runCommit([existingCoffee, existingCoffee], {
		rows: [coffee, coffee],
	}).commit();
	assert.deepEqual([full.inserted, full.skipped], [0, 2]);
	const partial = await runCommit([existingCoffee], { rows: [coffee, coffee] }).commit();
	assert.deepEqual([partial.inserted, partial.skipped], [1, 1]);
});

test('a deleted first copy leaves a gap that the next import fills without losing a row', async () => {
	const baseKey = '2025-03-01|kaffee|300|33333333-3333-4333-8333-333333333333';
	// Only the second copy of an earlier import is left; the WG holds one coffee.
	const run = runCommit([{ ...existingCoffee, importDuplicateKey: `${baseKey}|#2` }], {
		rows: [coffee, coffee],
	});
	const result = await run.commit();
	assert.deepEqual([result.inserted, result.skipped], [1, 1]);
	assert.equal(run.state.inserted[0]?.importDuplicateKey, baseKey);
});

test('an expense late on a Berlin evening counts as that Berlin day for duplicates', async () => {
	// 23:30 UTC on 28 Feb is already 1 March in Berlin.
	const lateExisting = { ...existingCoffee, occurredAt: new Date('2025-02-28T23:30:00.000Z') };
	const result = await runCommit([lateExisting], { rows: [coffee] }).commit();
	assert.deepEqual([result.inserted, result.skipped], [0, 1]);
});

test('an undated OCR row is a duplicate of the same purchase stored shortly after Berlin midnight', async () => {
	// 22:30 UTC on 28 July is already 29 July in Berlin; the re-import at 23:10 UTC names the same day.
	const lateExisting = {
		...existingCoffee,
		occurredAt: new Date('2026-07-28T22:30:00.000Z'),
		importDuplicateKey: '2026-07-29|kaffee|300|33333333-3333-4333-8333-333333333333',
	};
	const ocrRow = { ...coffee, date: '2026-07-28T23:10:00.000Z' };
	const result = await runCommit([lateExisting], { rows: [ocrRow] }).commit();
	assert.deepEqual([result.inserted, result.skipped], [0, 1]);
});

const foreignRow: ParsedExpense = {
	date: '2025-02-01',
	description: 'Strom',
	amountCents: 5000,
	currency: 'EUR',
	paidByName: 'Bob',
	splits: [{ memberName: 'Charlie', amountCents: 5000 }],
	warnings: [],
};
const threeMembers = { Alice: memberId, Bob: bobId, Charlie: charlieId };

test('a regular member cannot import a debt between two other members', async () => {
	const run = runCommit([], { rows: [foreignRow], mapping: threeMembers });
	const result = await run.commit();
	assert.equal(result.inserted, 0);
	assert.deepEqual(result.errors, [{ index: 0, reason: 'paid_by_must_include_caller' }]);
	assert.equal(run.state.inserted.length, 0);
});

test('a WG admin may import a shared history that includes other members', async () => {
	const run = runCommit([], {
		rows: [foreignRow],
		mapping: threeMembers,
		mayRecordForOthers: true,
	});
	const result = await run.commit();
	assert.equal(result.inserted, 1);
	assert.deepEqual(result.errors, []);
});

test("only the payer's own share is stored as settled", async () => {
	const row = {
		...coffee,
		amountCents: 1000,
		splits: [
			{ memberName: 'Alice', amountCents: 400 },
			{ memberName: 'Bob', amountCents: 600 },
		],
	};
	const run = runCommit([], { rows: [row], mapping: { Alice: memberId, Bob: bobId } });
	await run.commit();
	const settled = (debtorMemberId: string) =>
		(run.state.splits as Row[]).find((split) => split.debtorMemberId === debtorMemberId)?.settledAt;
	assert.ok(settled(memberId) instanceof Date);
	assert.equal(settled(bobId), null);
});

test('two file names mapped to one member are stored as one summed share', async () => {
	const row = {
		...coffee,
		date: '2025-03-04T12:00:00.000Z',
		amountCents: 1000,
		splits: [
			{ memberName: 'Alice', amountCents: 400 },
			{ memberName: 'Thomas', amountCents: 600 },
		],
	};
	const run = runCommit([], { rows: [row], mapping: { Alice: memberId, Thomas: memberId } });
	const result = await run.commit();
	assert.equal(result.inserted, 1);
	assert.deepEqual(
		(run.state.splits as Row[]).map((split) => split.amountCents),
		[1000],
	);
	assert.deepEqual(run.state.inserted[0]?.occurredAt, new Date(row.date));
});

test('an imported date stays the day it names far east of Greenwich', async () => {
	const row = { ...coffee, date: '2026-03-31T12:00:00.000Z' };
	for (const timeZone of ['Pacific/Auckland', 'Pacific/Kiritimati', 'Pacific/Pago_Pago']) {
		const run = runCommit([], { rows: [row], timeZone });
		await run.commit();
		const stored = run.state.inserted[0]?.occurredAt as Date;
		assert.equal(dayKeyOf(stored, timeZone), '2026-03-31', timeZone);
	}
});

test('a row whose shares do not add up to the amount is rejected', async () => {
	const row = { ...coffee, amountCents: 1000, splits: [{ memberName: 'Alice', amountCents: 900 }] };
	const result = await runCommit([], { rows: [row] }).commit();
	assert.equal(result.inserted, 0);
	assert.deepEqual(result.errors, [{ index: 0, reason: 'split_sum_mismatch' }]);
});

test('a row paid by a name without a mapping is rejected', async () => {
	const result = await runCommit([], { rows: [{ ...coffee, paidByName: 'Nobody' }] }).commit();
	assert.equal(result.inserted, 0);
	assert.deepEqual(result.errors, [{ index: 0, reason: 'payer_unmapped' }]);
});

test('an unmapped debtor leaves the shares short and the row is rejected', async () => {
	const row = {
		...coffee,
		amountCents: 1000,
		splits: [
			{ memberName: 'Alice', amountCents: 600 },
			{ memberName: 'Ghost', amountCents: 400 },
		],
	};
	const result = await runCommit([], { rows: [row] }).commit();
	assert.equal(result.inserted, 0);
	assert.deepEqual(result.errors, [{ index: 0, reason: 'split_sum_mismatch' }]);
});
