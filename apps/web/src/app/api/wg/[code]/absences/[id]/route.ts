import { and, eq } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { recordAuditEvent } from '@/core/audit';
import { db, memberAbsences } from '@/core/db';
import { withTransaction } from '@/core/db/transaction';
import { requireOwnerOrAdmin } from '@/core/guards/admin';
import { UUID_PATTERN } from '@/core/guards/api-auth';
import { requireWgMember } from '@/core/guards/require-wg-member';
import { withWgRoute } from '@/core/guards/with-wg-route';
import { badRequest, conflict, notFound, rateLimitResponse } from '@/core/http/api-errors';
import { parseBody } from '@/core/http/parse-body';
import { checkRateLimit, wgWriteLimiter } from '@/core/rate-limit';
import {
	ABSENCE_FIELD_ERRORS,
	absencePeriodFields,
	isPeriodOrdered,
	lockAndFindOverlap,
} from '@/features/chores/server/absence-write';

const updateAbsenceSchema = z.object(absencePeriodFields);

/** Replaces period and reason. Sent twice it writes the same again. */
export const PATCH = withWgRoute<{ id: string }>('absences PATCH', async (req, { code, id }) => {
	if (!UUID_PATTERN.test(id)) return badRequest('id_invalid');
	const parsed = await parseBody(req, updateAbsenceSchema, { fieldErrors: ABSENCE_FIELD_ERRORS });
	if (!parsed.ok) return parsed.response;
	const startDate = new Date(parsed.data.startDate);
	const endDate = new Date(parsed.data.endDate);
	const auth = await requireWgMember(req, code);
	if (!auth.ok) return auth.response;
	const { wg, member } = auth;
	if (!isPeriodOrdered(startDate, endDate, wg.timeZone)) return badRequest('date_range_invalid');

	const inWg = and(eq(memberAbsences.id, id), eq(memberAbsences.wgId, wg.id));
	const [target] = await db
		.select({ memberId: memberAbsences.memberId })
		.from(memberAbsences)
		.where(inWg)
		.limit(1);
	if (!target) return notFound('absence_not_found');
	const denied = await requireOwnerOrAdmin(wg.id, member, target.memberId);
	if (denied) return denied;
	const limited = rateLimitResponse(
		await checkRateLimit(wgWriteLimiter, `absence:${wg.id}:${member.memberId}`),
	);
	if (limited) return limited;

	const row = await withTransaction(async (tx) => {
		const period = { wg, memberId: target.memberId, startDate, endDate, exceptId: id };
		if (await lockAndFindOverlap(tx, period)) return 'overlap' as const;
		const [updated] = await tx
			.update(memberAbsences)
			.set({ startDate, endDate, reason: parsed.data.reason || null })
			.where(inWg)
			.returning();
		return updated;
	});
	if (row === 'overlap') {
		return conflict('absence_overlaps_existing', 'absence_overlaps_existing');
	}
	if (!row) return notFound('absence_not_found');
	const dates = { startDate: row.startDate.toISOString(), endDate: row.endDate.toISOString() };
	await recordAuditEvent({
		wgId: wg.id,
		memberId: member.memberId,
		eventType: 'absence.updated',
		entityType: 'member_absence',
		entityId: id,
		actorName: member.name,
		metadata: { memberId: row.memberId, ...dates },
	});
	return NextResponse.json({ absence: { ...row, ...dates } });
});

export const DELETE = withWgRoute<{ id: string }>('absences DELETE', async (req, { code, id }) => {
	if (!UUID_PATTERN.test(id)) return badRequest('id_invalid');
	const auth = await requireWgMember(req, code);
	if (!auth.ok) return auth.response;
	const wgId = auth.wg.id;

	// Only the absence's owner or a WG admin may delete it.
	const existing = await db
		.select({ memberId: memberAbsences.memberId })
		.from(memberAbsences)
		.where(and(eq(memberAbsences.id, id), eq(memberAbsences.wgId, wgId)))
		.limit(1);
	const target = existing[0];
	if (!target) return notFound('absence_not_found');
	const denied = await requireOwnerOrAdmin(wgId, auth.member, target.memberId);
	if (denied) return denied;
	const limited = rateLimitResponse(
		await checkRateLimit(wgWriteLimiter, `absence:${wgId}:${auth.member.memberId}`),
	);
	if (limited) return limited;

	const [row] = await db
		.delete(memberAbsences)
		.where(and(eq(memberAbsences.id, id), eq(memberAbsences.wgId, wgId)))
		.returning({
			id: memberAbsences.id,
			memberId: memberAbsences.memberId,
			startDate: memberAbsences.startDate,
			endDate: memberAbsences.endDate,
		});
	if (!row) return notFound('absence_not_found');
	await recordAuditEvent({
		wgId: wgId,
		memberId: auth.member.memberId,
		eventType: 'absence.deleted',
		entityType: 'member_absence',
		entityId: id,
		actorName: auth.member.name,
		metadata: {
			memberId: row.memberId,
			startDate: row.startDate.toISOString(),
			endDate: row.endDate.toISOString(),
		},
	});
	return NextResponse.json({ deleted: row.id });
});
