import 'server-only';
import { and, eq, gte, lte, ne, sql } from 'drizzle-orm';
import { z } from 'zod';
import { memberAbsences } from '@/core/db';
import type { DbTransaction } from '@/core/db/transaction';
import { dayKeyOf, endOfDay, startOfDay } from '@/core/utils/flat-day';
import { ABSENCE_REASON_MAX } from '@/features/chores/chore-limits';
import { isYearInRange } from '@/shared/lib/limits';

// Years outside the supported range would make the day math throw.
const absenceDateSchema = z
	.string()
	.datetime({ offset: true })
	.refine((value) => isYearInRange(new Date(value)));

/** The fields that adding and changing an absence share. */
export const absencePeriodFields = {
	startDate: absenceDateSchema,
	endDate: absenceDateSchema,
	reason: z.string().trim().max(ABSENCE_REASON_MAX).optional().nullable(),
};

export const ABSENCE_FIELD_ERRORS = {
	startDate: 'date_range_invalid',
	endDate: 'date_range_invalid',
	reason: 'reason_invalid',
} as const;

/** Ordered as instants and as days of the flat. */
export function isPeriodOrdered(startDate: Date, endDate: Date, zone: string): boolean {
	return startDate <= endDate && dayKeyOf(startDate, zone) <= dayKeyOf(endDate, zone);
}

/**
 * Whether the member is away on one of the days already, apart from the absence `exceptId`. Holds
 * the member's absences until the transaction ends, so two writes cannot both find the days free.
 */
export async function lockAndFindOverlap(
	tx: DbTransaction,
	{
		wg,
		memberId,
		startDate,
		endDate,
		exceptId,
	}: {
		wg: { id: string; timeZone: string };
		memberId: string;
		startDate: Date;
		endDate: Date;
		exceptId?: string;
	},
): Promise<boolean> {
	await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${`absence:${wg.id}:${memberId}`}))`);
	const overlapping = await tx
		.select({ id: memberAbsences.id })
		.from(memberAbsences)
		.where(
			and(
				eq(memberAbsences.wgId, wg.id),
				eq(memberAbsences.memberId, memberId),
				lte(memberAbsences.startDate, endOfDay(endDate, wg.timeZone)),
				gte(memberAbsences.endDate, startOfDay(startDate, wg.timeZone)),
				exceptId ? ne(memberAbsences.id, exceptId) : undefined,
			),
		)
		.limit(1);
	return overlapping.length > 0;
}
