import { and, asc, eq, inArray, isNull, lt } from 'drizzle-orm';
import { type NextRequest, NextResponse } from 'next/server';
import { recordAuditEvent } from '@/core/audit';
import { db, expenseSplits, expenses, recurringExpenses, wgMembers, wgs } from '@/core/db';
import { flatTimeZones, isReminderTime } from '@/core/db/flat-time-zones';
import { isUniqueViolation } from '@/core/db/pg-errors';
import { TransactionAbort } from '@/core/db/transaction';
import { requireCronSecret } from '@/core/infra/cron-auth';
import { monitorCron } from '@/core/infra/cron-monitor';
import { logApiError, withCronLogging } from '@/core/infra/observability';
import { dispatchNotificationSafely } from '@/core/notifications/notification-dispatch';
import {
	addMonthsFromAnchor,
	parseRecurringSplits,
	type RecurringSplit,
	recurringBookingBound,
	recurringSplitsMatchAmount,
} from '@/features/expenses/recurring-expenses';
import { rotateRemainderCents } from '@/features/expenses/recurring-split-rotation';
import { withExpensePaymentLock } from '@/features/expenses/server/expense-payments';
import { settledAtForOwnShare } from '@/features/expenses/split-math';

// Per-run cap and concurrency: an unbounded Promise.all over every due template
// opens one transaction each and exhausts the connection pool. Overdue templates
// stay due, so the remainder is drained by the following runs.
const TEMPLATE_LIMIT = 500;
const TEMPLATE_BATCH_SIZE = 10;

interface DueRecurring {
	id: string;
	wgId: string;
	paidByMemberId: string;
	description: string;
	category: string;
	amountCents: number;
	currency: string;
	intervalMonths: number;
	nextDueAt: Date;
	anchorAt: Date;
	splitsJson: string;
	wgName: string;
	shareCode: string;
}

interface CreatedAdvance {
	template: DueRecurring;
	expenseId: string;
}

interface TemplateAdvance {
	created: CreatedAdvance[];
	failed: boolean;
}

async function createExpenseForDueAt(
	template: DueRecurring,
	splits: RecurringSplit[],
	dueAt: Date,
): Promise<string | 'duplicate' | 'failed' | 'paused' | null> {
	try {
		// The expense and its splits are one fact and are written in one
		// transaction: a compensating delete is itself a database call, and if it
		// failed the orphaned expense would skew the balances of a WG that nobody is
		// watching, because the cron runs unattended.
		return await withExpensePaymentLock(template.wgId, async (tx) => {
			const [wg] = await tx
				.select({ id: wgs.id })
				.from(wgs)
				.where(eq(wgs.id, template.wgId))
				.for('key share');
			if (!wg) return null;

			const [current] = await tx
				.select({
					paidByMemberId: recurringExpenses.paidByMemberId,
					description: recurringExpenses.description,
					category: recurringExpenses.category,
					amountCents: recurringExpenses.amountCents,
					intervalMonths: recurringExpenses.intervalMonths,
					nextDueAt: recurringExpenses.nextDueAt,
					anchorAt: recurringExpenses.anchorAt,
					splitsJson: recurringExpenses.splitsJson,
					pausedAt: recurringExpenses.pausedAt,
				})
				.from(recurringExpenses)
				.where(
					and(eq(recurringExpenses.id, template.id), eq(recurringExpenses.wgId, template.wgId)),
				)
				.for('update');
			if (
				!current ||
				current.pausedAt !== null ||
				current.paidByMemberId !== template.paidByMemberId ||
				current.description !== template.description ||
				current.category !== template.category ||
				current.amountCents !== template.amountCents ||
				current.intervalMonths !== template.intervalMonths ||
				current.nextDueAt.getTime() !== template.nextDueAt.getTime() ||
				current.anchorAt.getTime() !== template.anchorAt.getTime() ||
				current.splitsJson !== template.splitsJson
			) {
				return null;
			}
			// A payer or debtor who moved out must not be charged new shares.
			// Pause instead of skipping silently: an unpaused due template would
			// stay at the front of the oldest-first run window and starve the
			// others. Resuming (after an edit) books it again.
			const memberIds = Array.from(
				new Set([template.paidByMemberId, ...splits.map((split) => split.debtorMemberId)]),
			);
			const activeMembers = await tx
				.select({ id: wgMembers.id })
				.from(wgMembers)
				.where(
					and(
						eq(wgMembers.wgId, template.wgId),
						inArray(wgMembers.id, memberIds),
						isNull(wgMembers.deactivatedAt),
					),
				);
			if (activeMembers.length !== memberIds.length) {
				await tx
					.update(recurringExpenses)
					.set({ pausedAt: new Date(), pausedReason: 'auto' })
					.where(
						and(eq(recurringExpenses.id, template.id), eq(recurringExpenses.wgId, template.wgId)),
					);
				logApiError('[cron/recurring-advance] paused template with inactive members', {
					recurringExpenseId: template.id,
					wgId: template.wgId,
				});
				return 'paused';
			}
			const [inserted] = await tx
				.insert(expenses)
				.values({
					wgId: template.wgId,
					paidByMemberId: template.paidByMemberId,
					amountCents: template.amountCents,
					currency: template.currency,
					description: template.description,
					category: template.category,
					recurringExpenseId: template.id,
					recurringDueAt: dueAt,
					occurredAt: dueAt,
				})
				.returning({ id: expenses.id });
			if (!inserted) throw new TransactionAbort('insert_failed');

			const bookedSplits = rotateRemainderCents(
				splits,
				template.amountCents,
				dueAt,
				template.intervalMonths,
			);
			await tx.insert(expenseSplits).values(
				bookedSplits.map((split: RecurringSplit) => ({
					expenseId: inserted.id,
					debtorMemberId: split.debtorMemberId,
					amountCents: split.amountCents,
					settledAt: settledAtForOwnShare(split.debtorMemberId, template.paidByMemberId),
				})),
			);

			return inserted.id;
		});
	} catch (err) {
		if (err instanceof TransactionAbort && err.code !== 'insert_failed') return null;
		// Unique (recurring_expense_id, recurring_due_at) ⇒ already advanced for this window.
		if (isUniqueViolation(err, 'expenses_recurring_due_unique_idx')) return 'duplicate';
		logApiError('[cron/recurring-advance] insert failed', err);
		return 'failed';
	}
}

/** Tells the WG why a template stopped booking; the pause itself has no other feed row. */
async function recordAutoPause(template: DueRecurring): Promise<void> {
	await recordAuditEvent({
		wgId: template.wgId,
		memberId: null,
		eventType: 'recurring.auto_paused',
		entityType: 'recurring_expense',
		entityId: template.id,
		metadata: { description: template.description },
	});
}

async function advanceTemplate(template: DueRecurring, bound: Date): Promise<TemplateAdvance> {
	const splits = parseRecurringSplits(template.splitsJson);
	if (!recurringSplitsMatchAmount(splits, template.amountCents)) {
		// Same starvation as an inactive member: take the broken template out of the run window.
		await db
			.update(recurringExpenses)
			.set({ pausedAt: new Date(), pausedReason: 'auto' })
			.where(and(eq(recurringExpenses.id, template.id), eq(recurringExpenses.wgId, template.wgId)));
		logApiError('[cron/recurring-advance] paused template with split sum mismatch', {
			recurringExpenseId: template.id,
			wgId: template.wgId,
		});
		await recordAutoPause(template);
		return { created: [], failed: false };
	}

	const now = new Date();
	const intervalMonths = Math.max(1, Math.floor(template.intervalMonths));
	// Anchor day keeps month-end due dates from drifting (31. → 28.02 → 31.03).
	const anchorDay = template.anchorAt.getUTCDate();
	const created: CreatedAdvance[] = [];
	let dueAt = template.nextDueAt;
	let nextDueAt = dueAt;
	let shouldUpdateTemplate = false;
	let failed = false;

	while (dueAt < bound) {
		const followingDueAt = addMonthsFromAnchor(dueAt, anchorDay, intervalMonths);
		const expenseId = await createExpenseForDueAt(template, splits, dueAt);
		if (expenseId === 'failed') {
			// Dues booked earlier in this loop still advance the template below.
			failed = true;
			break;
		}
		if (expenseId === 'paused') {
			await recordAutoPause(template);
			break;
		}
		if (expenseId === null) break;

		shouldUpdateTemplate = true;
		nextDueAt = followingDueAt;
		if (expenseId !== 'duplicate') {
			created.push({ template, expenseId });
		}
		dueAt = followingDueAt;
	}

	if (shouldUpdateTemplate) {
		const [updated] = await db
			.update(recurringExpenses)
			.set({
				nextDueAt,
				lastCreatedAt: now,
				updatedAt: now,
			})
			.where(
				and(
					eq(recurringExpenses.id, template.id),
					eq(recurringExpenses.wgId, template.wgId),
					eq(recurringExpenses.nextDueAt, template.nextDueAt),
					eq(recurringExpenses.intervalMonths, template.intervalMonths),
					eq(recurringExpenses.paidByMemberId, template.paidByMemberId),
					eq(recurringExpenses.amountCents, template.amountCents),
					eq(recurringExpenses.description, template.description),
					eq(recurringExpenses.splitsJson, template.splitsJson),
					isNull(recurringExpenses.pausedAt),
					eq(recurringExpenses.anchorAt, template.anchorAt),
				),
			)
			.returning({ id: recurringExpenses.id });
		if (!updated) return { created, failed };
	}

	return { created, failed };
}

/** Runs `task` over `items` at most {@link TEMPLATE_BATCH_SIZE} at a time. */
async function settleInBatches<T, R>(
	items: readonly T[],
	task: (item: T) => Promise<R>,
): Promise<PromiseSettledResult<R>[]> {
	const settled: PromiseSettledResult<R>[] = [];
	for (let index = 0; index < items.length; index += TEMPLATE_BATCH_SIZE) {
		settled.push(
			...(await Promise.allSettled(items.slice(index, index + TEMPLATE_BATCH_SIZE).map(task))),
		);
	}
	return settled;
}

/** Must match the `crons` entries in vercel.json (a test compares them). */
const RECURRING_ADVANCE_SCHEDULE = '10 0,8,16 * * *';

export const GET = withCronLogging(
	'recurring-advance',
	async (req: NextRequest): Promise<NextResponse> => {
		const denied = requireCronSecret(req);
		if (denied) return denied;
		return monitorCron('recurring-advance', RECURRING_ADVANCE_SCHEDULE, advanceDueTemplates);
	},
);

async function dueTemplates(zone: string, bound: Date, limit: number): Promise<DueRecurring[]> {
	return (await db
		.select({
			id: recurringExpenses.id,
			wgId: recurringExpenses.wgId,
			paidByMemberId: recurringExpenses.paidByMemberId,
			description: recurringExpenses.description,
			category: recurringExpenses.category,
			amountCents: recurringExpenses.amountCents,
			currency: recurringExpenses.currency,
			intervalMonths: recurringExpenses.intervalMonths,
			nextDueAt: recurringExpenses.nextDueAt,
			anchorAt: recurringExpenses.anchorAt,
			splitsJson: recurringExpenses.splitsJson,
			wgName: wgs.name,
			shareCode: wgs.shareCode,
		})
		.from(recurringExpenses)
		.innerJoin(wgs, eq(recurringExpenses.wgId, wgs.id))
		.where(
			and(
				eq(wgs.timeZone, zone),
				lt(recurringExpenses.nextDueAt, bound),
				isNull(recurringExpenses.pausedAt),
			),
		)
		.orderBy(asc(recurringExpenses.nextDueAt), asc(recurringExpenses.id))
		.limit(limit)) as DueRecurring[];
}

async function advanceDueTemplates(): Promise<NextResponse> {
	const now = new Date();
	const settled: PromiseSettledResult<TemplateAdvance>[] = [];
	for (const zone of await flatTimeZones()) {
		// The push about a charge must not fall into the quiet hours of the night, so the flats take
		// turns: each is met once a day.
		if (!isReminderTime(zone, now)) continue;
		const limit = TEMPLATE_LIMIT - settled.length;
		if (limit <= 0) break;
		// Due dates sit at noon, in part after this run: a template is due on its
		// day in the flat, not from its noon instant on.
		const bound = recurringBookingBound(now, zone);
		const due = await dueTemplates(zone, bound, limit);
		// allSettled, not all: one corrupt template (DB error, constraint
		// violation) must not block advancing every other WG's templates.
		settled.push(...(await settleInBatches(due, (template) => advanceTemplate(template, bound))));
	}
	if (settled.length === 0) return NextResponse.json({ ok: true, charged: 0 });
	const created: CreatedAdvance[] = [];
	let failedTemplates = 0;
	for (const result of settled) {
		if (result.status === 'fulfilled') {
			created.push(...result.value.created);
			if (result.value.failed) failedTemplates += 1;
		} else {
			failedTemplates += 1;
			logApiError('[cron/recurring-advance] template advance failed', result.reason);
		}
	}

	// Batched like the advances: on the 1st of the month hundreds of bookings
	// fire at once, and an unbounded fan-out would exhaust the small
	// connection pool (audit rows are then lost silently).
	await settleInBatches(created, async ({ template, expenseId }) => {
		await recordAuditEvent({
			wgId: template.wgId,
			memberId: null,
			eventType: 'recurring.charged',
			entityType: 'expense',
			entityId: expenseId,
			metadata: {
				recurringExpenseId: template.id,
				amountCents: template.amountCents,
				currency: template.currency,
				description: template.description,
			},
		});
		await dispatchNotificationSafely({
			wg: { id: template.wgId, name: template.wgName, shareCode: template.shareCode },
			event: 'expense.recurring_charged',
			payload: {
				description: template.description,
				amountCents: template.amountCents,
				currency: template.currency,
				expenseId,
			},
		});
	});

	// A 503 keeps a failed template visible in the cron log instead of reporting success.
	return NextResponse.json(
		{ ok: failedTemplates === 0, charged: created.length, failedTemplates },
		{ status: failedTemplates === 0 ? 200 : 503 },
	);
}
