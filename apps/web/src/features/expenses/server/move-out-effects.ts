import 'server-only';
import { and, asc, eq, isNull } from 'drizzle-orm';
import { chores, db, recurringExpenses } from '@/core/db';
import { parseRecurringSplits } from '../recurring-expenses';

/**
 * What stops when a member moves out, by title: their chores have nobody afterwards, and the daily
 * run pauses every fixed cost they pay or share.
 */
export async function loadMoveOutEffects(
	wgId: string,
	memberId: string,
): Promise<{ freedChores: string[]; pausedCosts: string[] }> {
	const [freed, templates] = await Promise.all([
		db
			.select({ title: chores.title })
			.from(chores)
			.where(and(eq(chores.wgId, wgId), eq(chores.assignedMemberId, memberId)))
			.orderBy(asc(chores.nextDueAt)),
		db
			.select({
				description: recurringExpenses.description,
				paidByMemberId: recurringExpenses.paidByMemberId,
				splitsJson: recurringExpenses.splitsJson,
			})
			.from(recurringExpenses)
			.where(and(eq(recurringExpenses.wgId, wgId), isNull(recurringExpenses.pausedAt)))
			.orderBy(asc(recurringExpenses.nextDueAt)),
	]);
	return {
		freedChores: freed.map((chore) => chore.title),
		pausedCosts: templates
			.filter(
				(template) =>
					template.paidByMemberId === memberId ||
					parseRecurringSplits(template.splitsJson).some(
						(split) => split.debtorMemberId === memberId,
					),
			)
			.map((template) => template.description),
	};
}
