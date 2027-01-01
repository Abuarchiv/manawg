import type { recurringExpenses } from '@/core/db';
import { dayKeyOf, instantOfDay, nextDayStart, startOfDay } from '@/core/utils/flat-day';
import { addMonthsFromAnchor, parseTimestamp } from '@/core/utils/time';
import { checkPaidByGuard } from '@/features/expenses/paid-by-guard';
import { SHARE_WEIGHT_MAX, SHARE_WEIGHT_MIN } from '@/features/expenses/share-weights';
import { validateSplits } from '@/features/expenses/split-math';

export { addMonthsFromAnchor };

/**
 * A due or anchor instant moved to noon of its calendar day in the flat, as the web form sends it.
 * The cron steps due dates on the UTC day, so an API client's local midnight (the previous UTC
 * day) would otherwise drift off the intended day and skip a month; see `instantOfDay`.
 */
export function noonOf(value: string | Date, zone: string): Date {
	const instant = new Date(value);
	return instantOfDay(dayKeyOf(instant, zone), zone) ?? instant;
}

/**
 * Exclusive upper bound of what a booking run at `now` books: the flat's midnight after today.
 * Due dates sit around noon, which can be later than the daily run (06:10 UTC), so comparing the due
 * instant with `now` would leave a template due today for the next day's run.
 */
export function recurringBookingBound(now: Date, zone: string): Date {
	return nextDayStart(startOfDay(now, zone), zone);
}

/** A due date may lie at most a year back, so a monthly template catches up 13 times at most. */
const MAX_CATCH_UP_OCCURRENCES = 13;

interface RecurringExpenseInput {
	id: string;
	description: string;
	amountCents: number;
	currency: string;
	nextDueAt: string;
}

interface RecurringCreationWindowInput {
	nextDueAt: string;
	lastCreatedAt: string | null;
}

export interface RecurringSplit {
	debtorMemberId: string;
	amountCents: number;
	/** Weight of a "shares" split; absent on equal and manual splits. */
	shares?: number | undefined;
}

/** API shape of a template row: ISO timestamps and parsed splits. */
export function serializeRecurringExpense(row: typeof recurringExpenses.$inferSelect) {
	return {
		...row,
		nextDueAt: row.nextDueAt.toISOString(),
		lastCreatedAt: row.lastCreatedAt?.toISOString() ?? null,
		pausedAt: row.pausedAt?.toISOString() ?? null,
		createdAt: row.createdAt.toISOString(),
		splits: parseRecurringSplits(row.splitsJson),
	};
}

export function getRecurringExpenseHref(shareCode: string, id: string): string {
	return `/wg/${encodeURIComponent(shareCode)}/expenses?recurring=${encodeURIComponent(id)}`;
}

export function parseRecurringSplits(splitsJson: string): RecurringSplit[] {
	try {
		const parsed = JSON.parse(splitsJson) as unknown;
		if (!Array.isArray(parsed)) return [];
		return parsed.flatMap((split) => {
			if (!split || typeof split !== 'object' || Array.isArray(split)) return [];
			const candidate = split as Record<string, unknown>;
			if (
				typeof candidate.debtorMemberId !== 'string' ||
				typeof candidate.amountCents !== 'number'
			) {
				return [];
			}
			const { shares } = candidate;
			const weight =
				typeof shares === 'number' &&
				Number.isInteger(shares) &&
				shares >= SHARE_WEIGHT_MIN &&
				shares <= SHARE_WEIGHT_MAX
					? { shares }
					: {};
			return [
				{ debtorMemberId: candidate.debtorMemberId, amountCents: candidate.amountCents, ...weight },
			];
		});
	} catch {
		return [];
	}
}

export function recurringSplitsMatchAmount(splits: RecurringSplit[], amountCents: number): boolean {
	return validateSplits(amountCents, splits).ok;
}

export function getDueRecurringExpenses<TItem extends RecurringExpenseInput>(
	items: TItem[],
	now = Date.now(),
): TItem[] {
	return items
		.filter((item) => {
			const nextDueAt = parseTimestamp(item.nextDueAt);
			return nextDueAt !== null && nextDueAt <= now;
		})
		.sort((a, b) => a.nextDueAt.localeCompare(b.nextDueAt));
}

interface RecurringAdvanceInput {
	nextDueAt: string;
	intervalMonths: number;
	/** Original cadence anchor. */
	anchorAt: string;
}

export function buildRecurringAdvance(
	input: RecurringAdvanceInput,
	now = new Date(),
): { nextDueAt: Date; lastCreatedAt: Date; anchorAt: Date } {
	const anchorMs = parseTimestamp(input.anchorAt);
	const anchor = anchorMs !== null ? new Date(anchorMs) : new Date(input.nextDueAt);
	return {
		nextDueAt: addMonthsFromAnchor(
			new Date(input.nextDueAt),
			anchor.getUTCDate(),
			input.intervalMonths,
		),
		lastCreatedAt: now,
		anchorAt: anchor,
	};
}

export function wasRecurringExpenseAlreadyCreated(input: RecurringCreationWindowInput): boolean {
	if (!input.lastCreatedAt) return false;
	const lastCreatedAt = parseTimestamp(input.lastCreatedAt);
	const nextDueAt = parseTimestamp(input.nextDueAt);
	return lastCreatedAt !== null && nextDueAt !== null && lastCreatedAt >= nextDueAt;
}

export function recurringDueDateMatchesExpected(current: string, expected: string): boolean {
	const currentTime = parseTimestamp(current);
	const expectedTime = parseTimestamp(expected);
	return currentTime !== null && expectedTime !== null && currentTime === expectedTime;
}

interface RecurringPreviewInput {
	nextDueAt: string | Date;
	intervalMonths: number;
	/** Original cadence anchor; its day keeps month-end templates on their day (31st, 30th). */
	anchorAt?: string | Date | null | undefined;
}

/** Whether a template can be changed, paused or deleted by this member: its creator or an admin. */
export function canManageRecurringTemplate(
	template: { createdByMemberId?: string | undefined },
	memberId: string,
	isAdmin: boolean,
): boolean {
	return isAdmin || !template.createdByMemberId || template.createdByMemberId === memberId;
}

/** Whether this member may book a template: when someone else pays, they need a share in it. */
export function canBookRecurringTemplate(
	template: { paidByMemberId: string; splits: RecurringSplit[] },
	memberId: string,
): boolean {
	return checkPaidByGuard(template.paidByMemberId, memberId, template.splits).ok;
}

export function previewNextOccurrences(input: RecurringPreviewInput, count: number): Date[] {
	if (count <= 0) return [];
	const months = Math.max(1, Math.floor(input.intervalMonths));
	const start = new Date(input.nextDueAt);
	if (Number.isNaN(start.getTime())) return [];
	const anchor = input.anchorAt ? new Date(input.anchorAt) : start;
	const anchorDay = (Number.isNaN(anchor.getTime()) ? start : anchor).getUTCDate();
	const occurrences: Date[] = [start];
	for (let i = 1; i < count; i += 1) {
		const previous = occurrences[i - 1];
		if (!previous) break;
		occurrences.push(addMonthsFromAnchor(previous, anchorDay, months));
	}
	return occurrences;
}

/**
 * How many bookings the next daily run catches up for a template whose due date lies in the
 * past or today (day of the flat); 0 when the date is later.
 */
export function countMissedOccurrences(
	nextDueAtIso: string,
	intervalMonths: number,
	zone: string,
	now = new Date(),
	anchorAt?: string,
): number {
	const start = new Date(nextDueAtIso);
	if (Number.isNaN(start.getTime())) return 0;
	const months = Math.max(1, Math.floor(intervalMonths));
	const anchorDay = new Date(anchorAt ?? nextDueAtIso).getUTCDate();
	const bound = recurringBookingBound(now, zone).getTime();
	let missed = 0;
	let due = start;
	while (due.getTime() < bound && missed < MAX_CATCH_UP_OCCURRENCES) {
		missed += 1;
		due = addMonthsFromAnchor(due, anchorDay, months);
	}
	return missed;
}

export interface RecurringTemplateEdit {
	id: string;
	description?: string | undefined;
	category?: string | undefined;
	amountCents?: number | undefined;
	/** Fixed at creation; only the template's own code is accepted. */
	currency?: string | undefined;
	paidByMemberId?: string | undefined;
	intervalMonths?: number | undefined;
	nextDueAt?: string | undefined;
	/** The due date the editor loaded; a booking since then makes the edit stale. */
	expectedNextDueAt?: string | undefined;
	/** The version the editor loaded; any save since then makes the edit stale. */
	expectedUpdatedAt?: string | undefined;
	splits?:
		| Array<{ debtorMemberId: string; amountCents: number; shares?: number | undefined }>
		| undefined;
	paused?: boolean | undefined;
}
