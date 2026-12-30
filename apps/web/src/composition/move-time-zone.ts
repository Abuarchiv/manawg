import 'server-only';
import { and, eq, gte, inArray, isNotNull, sql } from 'drizzle-orm';
import type { PgColumn } from 'drizzle-orm/pg-core';
import { chores, expenses, memberAbsences, recurringExpenses, wgEvents } from '@/core/db/schema';
import type { DbTransaction } from '@/core/db/transaction';
import { dayKeyOf, instantOfDay, moveWallTime } from '@/core/utils/flat-day';
import { ruleInZone } from '@/features/events/recurrence-shift';

/**
 * Keeps every stored day of the flat when its time zone changes: due dates and absences move to
 * the same day and clock time in the new zone, and an expense that would land on another day, and so
 * perhaps in another month's statement, is put back on its own. Timed events start at the instants they did, because
 * they are entered in the device's zone; a series repeats from there by the new clock, and
 * `ruleInZone` keeps its removed and last dates. All-day events are UTC days already.
 */
export async function moveWgToTimeZone(
	tx: DbTransaction,
	wgId: string,
	from: string,
	to: string,
): Promise<void> {
	// An edit form opened before the change must run into a version conflict.
	const bumped = (column: PgColumn) =>
		sql`greatest(clock_timestamp(), ${column} + interval '1 millisecond')`;
	const choreRows = await tx
		.select({ id: chores.id, nextDueAt: chores.nextDueAt, anchorAt: chores.anchorAt })
		.from(chores)
		.where(eq(chores.wgId, wgId))
		.orderBy(chores.id)
		.for('update');
	for (const row of choreRows) {
		await tx
			.update(chores)
			.set({
				nextDueAt: moveWallTime(row.nextDueAt, from, to),
				anchorAt: moveWallTime(row.anchorAt, from, to),
				updatedAt: bumped(chores.updatedAt),
			})
			.where(eq(chores.id, row.id));
	}
	const seriesRows = await tx
		.select({ id: wgEvents.id, startsAt: wgEvents.startsAt, recurrence: wgEvents.recurrence })
		.from(wgEvents)
		.where(and(eq(wgEvents.wgId, wgId), eq(wgEvents.allDay, false), isNotNull(wgEvents.recurrence)))
		.orderBy(wgEvents.id)
		.for('update');
	for (const row of seriesRows) {
		await tx
			.update(wgEvents)
			.set({
				recurrence: row.recurrence && ruleInZone(row.recurrence, row.startsAt, from, to),
				updatedAt: bumped(wgEvents.updatedAt),
			})
			.where(eq(wgEvents.id, row.id));
	}
	const absenceRows = await tx
		.select({
			id: memberAbsences.id,
			startDate: memberAbsences.startDate,
			endDate: memberAbsences.endDate,
		})
		.from(memberAbsences)
		.where(eq(memberAbsences.wgId, wgId))
		.orderBy(memberAbsences.id)
		.for('update');
	for (const row of absenceRows) {
		await tx
			.update(memberAbsences)
			.set({
				startDate: moveWallTime(row.startDate, from, to),
				endDate: moveWallTime(row.endDate, from, to),
			})
			.where(eq(memberAbsences.id, row.id));
	}
	const recurringRows = await tx
		.select({
			id: recurringExpenses.id,
			nextDueAt: recurringExpenses.nextDueAt,
			anchorAt: recurringExpenses.anchorAt,
		})
		.from(recurringExpenses)
		.where(eq(recurringExpenses.wgId, wgId))
		.orderBy(recurringExpenses.id)
		.for('update');
	const sameDay = (date: Date) => instantOfDay(dayKeyOf(date, from), to) ?? date;
	for (const row of recurringRows) {
		await tx
			.update(recurringExpenses)
			.set({
				nextDueAt: sameDay(row.nextDueAt),
				anchorAt: sameDay(row.anchorAt),
				updatedAt: bumped(recurringExpenses.updatedAt),
			})
			.where(eq(recurringExpenses.id, row.id));
		// The booking run books a charge before it moves the due date on. If the change falls in
		// between, the booked charge has to be found under the new instant, or it is booked twice.
		const booked = await tx
			.select({ id: expenses.id, dueAt: expenses.recurringDueAt })
			.from(expenses)
			.where(
				and(eq(expenses.recurringExpenseId, row.id), gte(expenses.recurringDueAt, row.nextDueAt)),
			);
		for (const { id, dueAt } of booked) {
			if (!dueAt) continue;
			await tx
				.update(expenses)
				.set({ recurringDueAt: sameDay(dueAt) })
				.where(eq(expenses.id, id));
		}
	}
	const expenseRows = await tx
		.select({ id: expenses.id, occurredAt: expenses.occurredAt })
		.from(expenses)
		.where(eq(expenses.wgId, wgId));
	const moved = Map.groupBy(
		expenseRows.filter((row) => dayKeyOf(row.occurredAt, from) !== dayKeyOf(row.occurredAt, to)),
		(row) => sameDay(row.occurredAt).getTime(),
	);
	for (const [occurredAt, rows] of moved) {
		const ids = rows.map((row) => row.id);
		await tx
			.update(expenses)
			.set({
				occurredAt: new Date(occurredAt),
				// A new version, but not "edited today": nobody touched the expense.
				updatedAt: sql`${expenses.updatedAt} + interval '1 millisecond'`,
			})
			.where(inArray(expenses.id, ids));
	}
}
