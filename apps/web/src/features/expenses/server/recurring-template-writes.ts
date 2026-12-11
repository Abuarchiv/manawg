import 'server-only';
import { and, eq, inArray, isNotNull, isNull, sql } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { recordAuditEvent } from '@/core/audit';
import { db, expenses, recurringExpenses, wgMembers } from '@/core/db';
import { rowHoldsPatch } from '@/core/db/row-holds-patch';
import { requireOwnerOrAdmin } from '@/core/guards/admin';
import { badRequest, conflict, forbidden, notFound } from '@/core/http/api-errors';
import { startOfBerlinDay } from '@/core/utils/berlin-day';
import { isRecurringDueAtEditAllowed } from '@/core/validators/recurring-due-date';
import { checkPaidByGuard } from '@/features/expenses/paid-by-guard';
import {
	addMonthsFromAnchor,
	berlinNoonOf,
	parseRecurringSplits,
	recurringBookingBound,
	recurringDueDateMatchesExpected,
	serializeRecurringExpense,
} from '@/features/expenses/recurring-expenses';
import {
	advanceRecurringDue,
	recordRecurringAdvanced,
} from '@/features/expenses/server/recurring-booking';
import {
	resplitByShares,
	splitValidationErrorCode,
	validateSplits,
} from '@/features/expenses/split-math';

type RecurringTemplate = typeof recurringExpenses.$inferSelect;
type Split = { debtorMemberId: string; amountCents: number; shares?: number | undefined };

interface Caller {
	wgId: string;
	member: { memberId: string; name: string };
}

export interface RecurringTemplateEdit {
	id: string;
	description?: string | undefined;
	category?: string | undefined;
	amountCents?: number | undefined;
	paidByMemberId?: string | undefined;
	intervalMonths?: number | undefined;
	nextDueAt?: string | undefined;
	/** The due date the editor loaded; a booking since then makes the edit stale. */
	expectedNextDueAt?: string | undefined;
	/** The version the editor loaded; any save since then makes the edit stale. */
	expectedUpdatedAt?: string | undefined;
	splits?: Split[] | undefined;
	paused?: boolean | undefined;
}

function auditMetadata(template: RecurringTemplate, splitCount: number) {
	return {
		description: template.description,
		amountCents: template.amountCents,
		currency: 'EUR',
		intervalMonths: template.intervalMonths,
		nextDueAt: template.nextDueAt.toISOString(),
		splitCount,
	};
}

function hasFinancialChange(
	edit: RecurringTemplateEdit,
	template: RecurringTemplate,
	splits: Split[],
	templateSplits: Split[],
): boolean {
	const existingSplits = new Map(
		templateSplits.map((split) => [split.debtorMemberId, split] as const),
	);
	const hasSplitChange =
		edit.splits !== undefined &&
		(splits.length !== templateSplits.length ||
			splits.some(({ debtorMemberId, amountCents, shares }) => {
				const existing = existingSplits.get(debtorMemberId);
				return existing?.amountCents !== amountCents || existing.shares !== shares;
			}));
	return (
		(edit.amountCents !== undefined && edit.amountCents !== template.amountCents) ||
		(edit.paidByMemberId !== undefined && edit.paidByMemberId !== template.paidByMemberId) ||
		hasSplitChange
	);
}

/** Whether the template already holds every value of the edit: the retry of a lost answer. */
function templateHoldsEdit(edit: RecurringTemplateEdit, template: RecurringTemplate): boolean {
	const templateSplits = parseRecurringSplits(template.splitsJson);
	return (
		rowHoldsPatch(template, {
			description: edit.description,
			category: edit.category,
			intervalMonths: edit.intervalMonths,
		}) &&
		!hasFinancialChange(edit, template, edit.splits ?? templateSplits, templateSplits) &&
		movedDueAt(edit.nextDueAt, template) === null &&
		(edit.paused === undefined || edit.paused === (template.pausedAt !== null))
	);
}

type PauseTransition = 'pause' | 'resume' | null;

function pauseTransition(
	paused: boolean | undefined,
	template: RecurringTemplate,
): PauseTransition {
	if (paused === true && !template.pausedAt) return 'pause';
	if (paused === false && template.pausedAt) return 'resume';
	return null;
}

/**
 * Resuming does not book the missed charges: the due date moves to the first cycle day from
 * today on (due today stays due); otherwise the cron would book every paused month. A template
 * the cron auto-paused (moved-out member, broken split sum) while it was due keeps its due date:
 * it points at the charge the cron did not book, so the cron books that charge, and any cycle up
 * to today, with the edited shares. A member's pause, even one after the due time, never does.
 */
function resumedDueAt(dueAt: Date, template: RecurringTemplate, intervalMonths: number): Date {
	// The cron books by Berlin day, so its 06:10 UTC run auto-pauses a charge due at noon.
	const autoPausedWhileDue = template.pausedAt && dueAt < recurringBookingBound(template.pausedAt);
	if (template.pausedReason === 'auto' && autoPausedWhileDue) return dueAt;
	const anchorDay = template.anchorAt.getUTCDate();
	const today = startOfBerlinDay(new Date());
	let next = dueAt;
	while (next < today) next = addMonthsFromAnchor(next, anchorDay, intervalMonths);
	return next;
}

/**
 * A requested due date on another calendar day than the current one, else null. A moved date is
 * stored at Berlin noon, like a new template's, so the cron's UTC-day stepping keeps the day.
 */
function movedDueAt(requested: string | undefined, template: RecurringTemplate): Date | null {
	if (requested === undefined || Date.parse(requested) === template.nextDueAt.getTime()) {
		return null;
	}
	const date = berlinNoonOf(requested);
	return date.toISOString().slice(0, 10) !== template.nextDueAt.toISOString().slice(0, 10)
		? date
		: null;
}

const AUDIT_EVENT = {
	pause: 'recurring.paused',
	resume: 'recurring.resumed',
	edit: 'recurring.updated',
} as const;

/**
 * The body fields that change the template itself; `paused`, `expectedNextDueAt` and
 * `expectedUpdatedAt` do not.
 */
export const EDIT_FIELDS = [
	'description',
	'category',
	'amountCents',
	'currency',
	'paidByMemberId',
	'intervalMonths',
	'nextDueAt',
	'splits',
] as const;

/** Whether a parsed PATCH body touches any template field (`currency` is validated by the routes). */
export function hasEditFields(
	edit: Partial<Record<(typeof EDIT_FIELDS)[number], unknown>>,
): boolean {
	return EDIT_FIELDS.some((field) => edit[field] !== undefined);
}

/**
 * Edit, pause or resume a template; that is the owner's (or an admin's) call. The update is a
 * compare-and-set on the due date (or on the pause state): an editor that loaded an older due
 * date, or a booking (cron or manual booking) that moved it meanwhile, must not get the stale date
 * written back. It also compares the `updatedAt` version, so two members editing the same
 * template cannot silently overwrite each other.
 */
export async function editRecurringTemplate(
	caller: Caller,
	template: RecurringTemplate,
	edit: RecurringTemplateEdit,
): Promise<NextResponse> {
	const { wgId, member } = caller;
	const denied = await requireOwnerOrAdmin(wgId, member, template.createdByMemberId);
	if (denied) return denied;
	const stale =
		(edit.expectedNextDueAt !== undefined &&
			!recurringDueDateMatchesExpected(template.nextDueAt.toISOString(), edit.expectedNextDueAt)) ||
		(edit.expectedUpdatedAt !== undefined &&
			new Date(edit.expectedUpdatedAt).getTime() !== template.updatedAt.getTime());
	if (stale) {
		return templateHoldsEdit(edit, template)
			? NextResponse.json({ recurringExpense: serializeRecurringExpense(template) })
			: conflict('recurring_expense_changed', 'recurring_expense_changed');
	}
	if (
		edit.nextDueAt !== undefined &&
		!isRecurringDueAtEditAllowed(edit.nextDueAt, template.nextDueAt)
	) {
		return badRequest('due_date_invalid');
	}
	const paidByMemberId = edit.paidByMemberId ?? template.paidByMemberId;
	const templateSplits = parseRecurringSplits(template.splitsJson);
	const amountCents = edit.amountCents ?? template.amountCents;
	// A weighted template follows an amount change on its own; other splits must be resent.
	const splits =
		edit.splits ??
		(amountCents === template.amountCents ? null : resplitByShares(templateSplits, amountCents)) ??
		templateSplits;
	const intervalMonths = edit.intervalMonths ?? template.intervalMonths;
	const splitCheck = validateSplits(amountCents, splits);
	if (!splitCheck.ok) return badRequest(splitValidationErrorCode(splitCheck.reason));

	const onlyPause = edit.paused !== undefined && !hasEditFields(edit);
	const memberIds = Array.from(new Set([paidByMemberId, ...splits.map((s) => s.debtorMemberId)]));
	const memberRows = await db
		.select({ id: wgMembers.id })
		.from(wgMembers)
		.where(
			and(
				eq(wgMembers.wgId, wgId),
				inArray(wgMembers.id, memberIds),
				// A template stays pausable after a participant left.
				...(onlyPause && edit.paused === true ? [] : [isNull(wgMembers.deactivatedAt)]),
			),
		);
	if (memberRows.length !== memberIds.length) return badRequest('member_not_in_wg');
	if (
		hasFinancialChange(edit, template, splits, templateSplits) &&
		!checkPaidByGuard(paidByMemberId, member.memberId, splits).ok
	) {
		return forbidden('paid_by_must_include_caller', 'paid_by_must_include_caller');
	}

	const transition = pauseTransition(edit.paused, template);
	if (onlyPause && transition === null) {
		return NextResponse.json({ recurringExpense: serializeRecurringExpense(template) });
	}
	// Only a really moved due date re-anchors the cadence. The edit form resends the unchanged
	// date on every save; re-anchoring then would pin a clamped 28.02. as the new anchor day and
	// lose the 31st.
	const moved = movedDueAt(edit.nextDueAt, template);
	const dueAt = moved ?? template.nextDueAt;
	const expectedVersion = edit.expectedUpdatedAt
		? new Date(edit.expectedUpdatedAt)
		: template.updatedAt;
	const byId = and(eq(recurringExpenses.id, template.id), eq(recurringExpenses.wgId, wgId));
	const [updated] = await db
		.update(recurringExpenses)
		.set({
			description: edit.description ?? template.description,
			category: edit.category ?? template.category,
			amountCents,
			paidByMemberId,
			intervalMonths,
			nextDueAt:
				transition === 'resume' && edit.nextDueAt === undefined
					? resumedDueAt(dueAt, template, intervalMonths)
					: dueAt,
			anchorAt: moved ?? template.anchorAt,
			splitsJson: JSON.stringify(splits),
			updatedAt: sql`greatest(clock_timestamp(), ${recurringExpenses.updatedAt} + interval '1 millisecond')`,
			...(transition === 'pause' ? { pausedAt: new Date(), pausedReason: null } : {}),
			...(transition === 'resume' ? { pausedAt: null, pausedReason: null } : {}),
		})
		.where(
			and(
				byId,
				// Pause and resume rewrite every field from the loaded snapshot, so they
				// compare the due date too: a booking or edit in between must not be undone.
				eq(recurringExpenses.nextDueAt, template.nextDueAt),
				sql`date_trunc('milliseconds', ${recurringExpenses.updatedAt}) = ${expectedVersion}`,
				transition === 'pause'
					? isNull(recurringExpenses.pausedAt)
					: transition === 'resume'
						? isNotNull(recurringExpenses.pausedAt)
						: undefined,
			),
		)
		.returning();
	if (!updated) {
		const [current] = await db.select().from(recurringExpenses).where(byId).limit(1);
		if (!current) return notFound('recurring_expense_not_found');
		// A concurrent request already paused or resumed it, or saved these very values.
		if (
			(transition === 'pause' && current.pausedAt !== null) ||
			(transition === 'resume' && current.pausedAt === null) ||
			templateHoldsEdit(edit, current)
		) {
			return NextResponse.json({ recurringExpense: serializeRecurringExpense(current) });
		}
		return conflict('recurring_expense_changed', 'recurring_expense_changed');
	}
	await recordAuditEvent({
		wgId,
		memberId: member.memberId,
		eventType: AUDIT_EVENT[transition ?? 'edit'],
		entityType: 'recurring_expense',
		entityId: updated.id,
		actorName: member.name,
		metadata: {
			...auditMetadata(updated, splits.length),
			pausedAt: updated.pausedAt?.toISOString() ?? null,
		},
	});
	return NextResponse.json({ recurringExpense: serializeRecurringExpense(updated) });
}

/** Delete a template, for its owner or an admin. Booked charges stay. */
export async function deleteRecurringTemplate(caller: Caller, id: string): Promise<NextResponse> {
	const { wgId, member } = caller;
	const byId = and(eq(recurringExpenses.id, id), eq(recurringExpenses.wgId, wgId));
	const [template] = await db.select().from(recurringExpenses).where(byId).limit(1);
	if (!template) return notFound('recurring_expense_not_found');
	const denied = await requireOwnerOrAdmin(wgId, member, template.createdByMemberId);
	if (denied) return denied;

	const deleted = await db
		.delete(recurringExpenses)
		.where(byId)
		.returning({ id: recurringExpenses.id });
	if (deleted.length === 0) return notFound('recurring_expense_not_found');

	await recordAuditEvent({
		wgId,
		memberId: member.memberId,
		eventType: 'recurring.deleted',
		entityType: 'recurring_expense',
		entityId: template.id,
		actorName: member.name,
		metadata: {
			description: template.description,
			amountCents: template.amountCents,
			currency: 'EUR',
			intervalMonths: template.intervalMonths,
			nextDueAt: template.nextDueAt.toISOString(),
		},
	});
	return NextResponse.json({ deleted: true });
}

/**
 * Move a template's due date on by one interval after a member booked the charge. Every member
 * may do this, but only while a booking for the current due date exists (otherwise the charge
 * would be skipped); the compare-and-set on `expectedNextDueAt` keeps two bookings from
 * advancing twice.
 */
export async function advanceRecurringTemplate(
	caller: Caller,
	template: RecurringTemplate,
	expectedNextDueAt: string | undefined,
): Promise<NextResponse> {
	const { wgId, member } = caller;
	if (
		expectedNextDueAt &&
		!recurringDueDateMatchesExpected(template.nextDueAt.toISOString(), expectedNextDueAt)
	) {
		return conflict('recurring_expense_already_advanced');
	}
	if (template.pausedAt) return badRequest('recurring_paused');
	const [booked] = await db
		.select({ id: expenses.id })
		.from(expenses)
		.where(
			and(
				eq(expenses.wgId, wgId),
				eq(expenses.recurringExpenseId, template.id),
				eq(expenses.recurringDueAt, template.nextDueAt),
			),
		)
		.limit(1);
	if (!booked) return conflict('recurring_expense_not_booked');
	const updated = await advanceRecurringDue(db, template);
	if (!updated) {
		const [current] = await db
			.select()
			.from(recurringExpenses)
			.where(and(eq(recurringExpenses.id, template.id), eq(recurringExpenses.wgId, wgId)))
			.limit(1);
		if (!current) return notFound('recurring_expense_not_found');
		if (
			!recurringDueDateMatchesExpected(
				current.nextDueAt.toISOString(),
				template.nextDueAt.toISOString(),
			)
		) {
			return conflict('recurring_expense_already_advanced');
		}
		if (current.pausedAt) return badRequest('recurring_paused');
		return conflict('recurring_expense_already_advanced');
	}
	await recordRecurringAdvanced(member.memberId, updated);
	return NextResponse.json({ recurringExpense: serializeRecurringExpense(updated) });
}
