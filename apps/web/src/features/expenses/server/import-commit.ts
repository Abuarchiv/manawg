import 'server-only';
import { and, eq, inArray, isNull, sql } from 'drizzle-orm';
import { recordAuditEvent } from '@/core/audit';
import { db, expenseImports, expenseSplits, expenses, wgMembers } from '@/core/db';
import { bodyCodec, type Prepared, withIdempotentWrite } from '@/core/db/idempotent-write';
import type { DbTransaction } from '@/core/db/transaction';
import { TransactionAbort } from '@/core/db/transaction-abort';
import {
	dispatchNotificationSafely,
	type NotificationDispatchWarning,
} from '@/core/notifications/notification-dispatch';
import { dayKeyOf, instantOfDay } from '@/core/utils/flat-day';
import { importCategory } from '@/features/expenses/expense-default-category';
import { checkPaidByGuard } from '@/features/expenses/paid-by-guard';
import { withExpensePaymentLock } from '@/features/expenses/server/expense-payments';
import {
	buildDuplicateKey,
	claimStorageKey,
	loadDuplicateState,
} from '@/features/expenses/server/import-duplicate-keys';
import { settledAtForOwnShare } from '@/features/expenses/split-math';
import type { Locale } from '@/shared/i18n/locale';
import type { ImportSource, ParsedExpense } from '../import-parsers';

export interface CommitInput {
	wg: { id: string; name: string; shareCode: string; timeZone: string };
	source: ImportSource;
	importedByMemberId: string;
	importedByName: string;
	/**
	 * WG admins may import a full shared history, including rows they were not
	 * part of. Everyone else is held to the same paid-by rule as manual entry.
	 */
	mayRecordForOthers: boolean;
	expenses: ReadonlyArray<{ parsed: ParsedExpense; skip: boolean }>;
	mapping: Readonly<Record<string, string | null>>;
	skipDuplicates: boolean;
	rawPayloadHash: string;
	/** The importer's language; it breaks ties when a word means something else elsewhere. */
	ui: Locale;
}

interface CommitResult {
	importId: string;
	inserted: number;
	skipped: number;
	errors: Array<{ index: number; reason: string }>;
	warning: NotificationDispatchWarning;
}

/**
 * Every member in a row that will be imported must belong to this WG. Skipped
 * preview rows are excluded; validation runs before the import row exists.
 */
async function assertMembersInWg(
	input: CommitInput,
	executor: Pick<DbTransaction, 'select'> = db,
): Promise<void> {
	const memberIds = new Set<string>();
	for (const item of input.expenses) {
		if (item.skip) continue;
		const paid = input.mapping[item.parsed.paidByName];
		if (paid) memberIds.add(paid);
		for (const split of item.parsed.splits) {
			const mapped = input.mapping[split.memberName];
			if (mapped) memberIds.add(mapped);
		}
	}
	const memberIdsList = Array.from(memberIds);
	if (memberIdsList.length === 0) return;

	const memberRows = await executor
		.select({ id: wgMembers.id })
		.from(wgMembers)
		.where(
			and(
				eq(wgMembers.wgId, input.wg.id),
				inArray(wgMembers.id, memberIdsList),
				isNull(wgMembers.deactivatedAt),
			),
		);
	const validIds = new Set(memberRows.map((m) => m.id));
	for (const id of memberIdsList) {
		if (!validIds.has(id)) throw new TransactionAbort('member_not_in_wg');
	}
}

type SplitRow = { debtorMemberId: string; amountCents: number };

type PreparedRow =
	| {
			ok: true;
			paidByMemberId: string;
			splitRows: SplitRow[];
			occurredAt: Date;
			duplicateKey: string;
	  }
	| { ok: false; reason: string };

/**
 * Turns one parsed row into what the insert needs, or into the reason why it
 * cannot be inserted. A rejected row is reported back to the user and does not
 * abort the import; only a failing database call does.
 */
function prepareRow(input: CommitInput, parsed: ParsedExpense): PreparedRow {
	const paidByMemberId = input.mapping[parsed.paidByName];
	if (!paidByMemberId) return { ok: false, reason: 'payer_unmapped' };

	// Two names in the file can be mapped to the same member (e.g. "Tom" and "Thomas").
	// A member may have only one share (as with manual expenses), otherwise the expense could
	// not be edited later: amounts are summed.
	const amountByDebtor = new Map<string, number>();
	for (const s of parsed.splits) {
		const debtorMemberId = input.mapping[s.memberName];
		if (!debtorMemberId) continue;
		amountByDebtor.set(debtorMemberId, (amountByDebtor.get(debtorMemberId) ?? 0) + s.amountCents);
	}
	const splitRows: SplitRow[] = Array.from(amountByDebtor, ([debtorMemberId, amountCents]) => ({
		debtorMemberId,
		amountCents,
	}));
	if (splitRows.length === 0) return { ok: false, reason: 'no_valid_splits' };

	const splitSum = splitRows.reduce((acc, s) => acc + s.amountCents, 0);
	if (splitSum !== parsed.amountCents) return { ok: false, reason: 'split_sum_mismatch' };

	if (!input.mayRecordForOthers) {
		const guard = checkPaidByGuard(paidByMemberId, input.importedByMemberId, splitRows);
		if (!guard.ok) return { ok: false, reason: guard.reason };
	}

	const occurredAt = importedDay(parsed.date, input.wg.timeZone);
	return {
		ok: true,
		paidByMemberId,
		splitRows,
		occurredAt,
		duplicateKey: buildDuplicateKey(
			occurredAt.toISOString(),
			parsed.description,
			parsed.amountCents,
			paidByMemberId,
			parsed.currency,
			input.wg.timeZone,
		),
	};
}

/**
 * The parsers write a date as noon UTC, which is the next day already far east of Greenwich; there
 * the row gets an instant of its own day. Any other time is a real instant (a receipt without a date
 * counts as bought now).
 */
function importedDay(date: string, zone: string): Date {
	const noon = new Date(date);
	const [day = '', time] = noon.toISOString().split('T');
	if (time !== '12:00:00.000Z') return noon;
	return dayKeyOf(noon, zone) === day ? noon : (instantOfDay(day, zone) ?? noon);
}

interface ImportWriteResult {
	importId: string;
	inserted: number;
	skipped: number;
	errors: Array<{ index: number; reason: string }>;
	/** What was inserted, summed for each currency on its own. */
	totals: Record<string, number>;
}

function isCommitResult(value: unknown): value is CommitResult {
	if (value === null || typeof value !== 'object' || Array.isArray(value)) return false;
	const body = value as Record<string, unknown>;
	return (
		Object.keys(body).length === 5 &&
		typeof body.importId === 'string' &&
		body.importId.length > 0 &&
		Number.isInteger(body.inserted) &&
		Number(body.inserted) >= 0 &&
		Number.isInteger(body.skipped) &&
		Number(body.skipped) >= 0 &&
		Array.isArray(body.errors) &&
		body.errors.every(
			(error: unknown) =>
				error !== null &&
				typeof error === 'object' &&
				Number.isInteger((error as { index?: unknown }).index) &&
				typeof (error as { reason?: unknown }).reason === 'string',
		) &&
		(body.warning === null ||
			body.warning === 'notification_delivery_failed' ||
			body.warning === 'notification_delivery_unknown')
	);
}

/**
 * Writes the import row, every accepted expense with its splits and the final
 * counters. Runs inside one transaction, so a failure anywhere leaves the WG
 * exactly as it was: an expense without splits, or expenses without the import
 * row that documents where they came from, would both be wrong balances.
 */
export async function writeImport(tx: DbTransaction, input: CommitInput) {
	// The prepare check ran before the payment lock; a member who moved out since is caught here.
	await assertMembersInWg(input, tx);
	const [imp] = await tx
		.insert(expenseImports)
		.values({
			wgId: input.wg.id,
			source: input.source,
			importedByMemberId: input.importedByMemberId,
			rowCountTotal: input.expenses.length,
			rawPayloadHash: input.rawPayloadHash,
			memberMapping: input.mapping,
		})
		.returning({ id: expenseImports.id });
	if (!imp) throw new Error('import_insert_failed');

	const errors: Array<{ index: number; reason: string }> = [];
	let inserted = 0;
	let skipped = 0;
	const totals: Record<string, number> = {};

	const existing = input.skipDuplicates
		? await loadDuplicateState(tx, input.wg.id, input.wg.timeZone)
		: { counts: new Map<string, number>(), usedKeys: new Set<string>() };
	const seenInFile = new Map<string, number>();

	for (let i = 0; i < input.expenses.length; i += 1) {
		const item = input.expenses[i];
		if (!item) continue;
		if (item.skip) {
			skipped += 1;
			continue;
		}
		const parsed = item.parsed;
		const prepared = prepareRow(input, parsed);
		if (!prepared.ok) {
			errors.push({ index: i, reason: prepared.reason });
			continue;
		}
		const occurrence = (seenInFile.get(prepared.duplicateKey) ?? 0) + 1;
		seenInFile.set(prepared.duplicateKey, occurrence);
		if (input.skipDuplicates && occurrence <= (existing.counts.get(prepared.duplicateKey) ?? 0)) {
			skipped += 1;
			continue;
		}
		// Later copies get a suffix so the unique index keeps them; earlier deletions leave gaps.
		const storedKey = input.skipDuplicates
			? claimStorageKey(prepared.duplicateKey, existing.usedKeys)
			: null;

		const expenseInsert = tx.insert(expenses).values({
			wgId: input.wg.id,
			paidByMemberId: prepared.paidByMemberId,
			amountCents: parsed.amountCents,
			currency: parsed.currency,
			description: parsed.description,
			category: importCategory(parsed.description, input.ui),
			importId: imp.id,
			importDuplicateKey: storedKey,
			occurredAt: prepared.occurredAt,
		});
		const [row] = input.skipDuplicates
			? await expenseInsert
					.onConflictDoNothing({
						target: [expenses.wgId, expenses.importDuplicateKey],
						where: sql`${expenses.importDuplicateKey} IS NOT NULL`,
					})
					.returning({ id: expenses.id })
			: await expenseInsert.returning({ id: expenses.id });
		if (!row) {
			if (input.skipDuplicates) {
				skipped += 1;
			} else {
				errors.push({ index: i, reason: 'insert_failed' });
			}
			continue;
		}

		await tx.insert(expenseSplits).values(
			prepared.splitRows.map((s) => ({
				expenseId: row.id,
				debtorMemberId: s.debtorMemberId,
				amountCents: s.amountCents,
				settledAt: settledAtForOwnShare(s.debtorMemberId, prepared.paidByMemberId),
			})),
		);
		inserted += 1;
		totals[parsed.currency] = (totals[parsed.currency] ?? 0) + parsed.amountCents;
	}

	await tx
		.update(expenseImports)
		.set({
			rowCountInserted: inserted,
			rowCountSkipped: skipped,
			errorCount: errors.length,
			finishedAt: new Date(),
		})
		.where(eq(expenseImports.id, imp.id));

	const body: CommitResult = { importId: imp.id, inserted, skipped, errors, warning: null };
	const value: ImportWriteResult = { ...body, totals };
	return { status: 200, body, context: value };
}

const importCommitCodec = bodyCodec(isCommitResult);

export type ImportCommitOutcome<S> =
	| { kind: 'stopped'; response: S }
	| { kind: 'replayed'; result: CommitResult }
	| { kind: 'committed'; result: CommitResult };

/**
 * Commit an import at most once per Idempotency-Key. `prepare` runs the caller's checks after a
 * stored result missed and before the claim, and yields the import to write. The whole import
 * is one transaction under the WG's payment lock, so a failure leaves the WG as it was; a stored
 * result replays however many rows it lists.
 */
export async function commitImport<S>(
	replay: { scope: string; key: string | null },
	prepare: () => Promise<Prepared<CommitInput, S>>,
): Promise<ImportCommitOutcome<S>> {
	let importInput: CommitInput | null = null;
	const result = await withIdempotentWrite(
		{
			scope: replay.scope,
			key: replay.key,
			codec: importCommitCodec,
			maxStoredBytes: null,
			prepare: async () => {
				const prepared = await prepare();
				if ('input' in prepared) {
					importInput = prepared.input;
					await assertMembersInWg(prepared.input);
				}
				return prepared;
			},
			inTransaction: (work) => {
				if (!importInput) throw new Error('import_input_missing');
				return withExpensePaymentLock(importInput.wg.id, work);
			},
		},
		writeImport,
	);
	if (result.kind === 'stopped') return result;
	if (result.kind === 'replayed' || !result.context || !importInput) {
		return { kind: 'replayed', result: result.body as CommitResult };
	}
	return { kind: 'committed', result: await announceImport(importInput, result.context) };
}

/** Tell the WG about an import that already committed; a failure here must not undo it. */
async function announceImport(input: CommitInput, value: ImportWriteResult): Promise<CommitResult> {
	const { importId, inserted, skipped, errors, totals } = value;
	// A re-import that skips every row changed nothing, so there is nothing to tell the WG.
	if (inserted === 0) return { importId, inserted, skipped, errors, warning: null };
	await recordAuditEvent({
		wgId: input.wg.id,
		memberId: input.importedByMemberId,
		eventType: 'import.completed',
		entityType: 'expense_import',
		entityId: importId,
		actorName: input.importedByName,
		metadata: {
			source: input.source,
			inserted,
			skipped,
			errorCount: errors.length,
			totals,
		},
	});

	const { warning } = await dispatchNotificationSafely({
		wg: input.wg,
		event: 'import.completed',
		payload: {
			actorName: input.importedByName,
			inserted,
		},
		excludeMemberId: input.importedByMemberId,
	});

	return { importId, inserted, skipped, errors, warning };
}
