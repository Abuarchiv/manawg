import type { OfflineAction } from '@/core/offline/offline-queue';
import { addMonths } from '@/core/utils/time';

/** Scheduling and queue checks for fixed-cost templates, kept pure for tests. */

interface TemplateSchedulePlan {
	/** Unclamped start day sent as anchor for a new template; null when editing or not known. */
	startsAt: string | null;
	nextDueAt: Date;
}

interface TemplateScheduleInput {
	/** The template being edited keeps its due date. */
	editingNextDueAt: string | null;
	/** A queued template being edited keeps the due date it was queued with. */
	queuedNextDueAt: number | null;
	/** The start day it was queued with. */
	queuedAnchorAt?: string | null;
	intervalMonths: number;
	today: () => Date;
}

/**
 * A new template starts today and is first due one interval later. The unclamped start day is
 * sent as the anchor, so a template begun on the 31st keeps billing on month ends instead of
 * sticking to the 28th.
 */
export function planTemplateSchedule({
	editingNextDueAt,
	queuedNextDueAt,
	queuedAnchorAt = null,
	intervalMonths,
	today,
}: TemplateScheduleInput): TemplateSchedulePlan {
	if (editingNextDueAt !== null) return { startsAt: null, nextDueAt: new Date(editingNextDueAt) };
	if (queuedNextDueAt !== null) {
		return { startsAt: queuedAnchorAt, nextDueAt: new Date(queuedNextDueAt) };
	}
	const startsAt = today();
	return { startsAt: startsAt.toISOString(), nextDueAt: addMonths(startsAt, intervalMonths) };
}

/** True while booking this due date of the template is already waiting in the offline queue. */
export function isRecurringBookingQueued(
	queue: readonly OfflineAction[],
	target: { wgId: string; shareCode: string; memberId: string },
	template: { id: string; nextDueAt: string },
): boolean {
	return queue.some(
		(action) =>
			action.shareCode === target.shareCode &&
			action.memberId === target.memberId &&
			(action.wgId === undefined || action.wgId === target.wgId) &&
			(action.type === 'expense.create' || action.type === 'recurring.advance') &&
			action.payload.recurringExpenseId === template.id &&
			action.payload.expectedRecurringNextDueAt === template.nextDueAt,
	);
}
