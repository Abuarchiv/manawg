import { and, eq, inArray, sql } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { recordAuditEvent } from '@/core/audit';
import { chores, memberAbsences } from '@/core/db';
import { lockActiveMember } from '@/core/db/member-departure';
import { withTransaction } from '@/core/db/transaction';
import { UUID_PATTERN } from '@/core/guards/api-auth';
import { requireWgMember } from '@/core/guards/require-wg-member';
import { withWgRoute } from '@/core/guards/with-wg-route';
import { badRequest, notFound, rateLimitResponse } from '@/core/http/api-errors';
import { parseBody } from '@/core/http/parse-body';
import { dispatchNotificationSafely } from '@/core/notifications/notification-dispatch';
import { checkRateLimit, wgWriteLimiter } from '@/core/rate-limit';
import { MS_PER_DAY } from '@/core/utils/time';
import { getAbsentMemberIds } from '@/features/chores/absence';
import { isDueWithin } from '@/features/chores/handover';
import { closeChoreSwapRequest } from '@/features/chores/server/resolve-swap-request';

const HANDOVERS_MAX = 100;

const handoverSchema = z.object({
	handovers: z
		.array(z.object({ choreId: z.string().uuid(), toMemberId: z.string().uuid() }))
		.min(1)
		.max(HANDOVERS_MAX),
});

/**
 * Hands chores of the caller that fall into their own absence to flatmates. A chore that changed
 * meanwhile is skipped; one that already is with its new member counts as handed over, so a
 * repeated request does nothing.
 */
export const POST = withWgRoute<{ id: string }>(
	'absences handover POST',
	async (req, { code, id }) => {
		if (!UUID_PATTERN.test(id)) return badRequest('id_invalid');
		const parsed = await parseBody(req, handoverSchema);
		if (!parsed.ok) return parsed.response;
		const auth = await requireWgMember(req, code);
		if (!auth.ok) return auth.response;
		const wgId = auth.wg.id;
		const callerId = auth.member.memberId;
		const limited = rateLimitResponse(
			await checkRateLimit(wgWriteLimiter, `absence:${wgId}:${callerId}`),
		);
		if (limited) return limited;

		const targets = new Map(parsed.data.handovers.map((item) => [item.choreId, item.toMemberId]));
		const written = await withTransaction(async (tx) => {
			// Locked before the chores, as an edit does: a new assignee cannot leave meanwhile.
			const active = new Set<string>();
			for (const memberId of [...new Set(targets.values())].sort()) {
				if (await lockActiveMember(tx, wgId, memberId)) active.add(memberId);
			}
			const absences = await tx
				.select({
					id: memberAbsences.id,
					memberId: memberAbsences.memberId,
					startDate: memberAbsences.startDate,
					endDate: memberAbsences.endDate,
				})
				.from(memberAbsences)
				.where(eq(memberAbsences.wgId, wgId));
			const periods = absences.map((row) => ({
				id: row.id,
				memberId: row.memberId,
				startDate: row.startDate.toISOString(),
				endDate: row.endDate.toISOString(),
			}));
			const period = periods.find((row) => row.id === id && row.memberId === callerId);
			if (!period) return null;
			const rows = await tx
				.select({
					id: chores.id,
					assignedMemberId: chores.assignedMemberId,
					nextDueAt: chores.nextDueAt,
				})
				.from(chores)
				.where(and(eq(chores.wgId, wgId), inArray(chores.id, [...targets.keys()])))
				.orderBy(chores.id)
				.for('update');
			const handedOver: string[] = [];
			const changed: Array<typeof chores.$inferSelect> = [];
			for (const row of rows) {
				const toMemberId = targets.get(row.id);
				if (!toMemberId || toMemberId === callerId) continue;
				if (row.assignedMemberId === toMemberId) {
					handedOver.push(row.id);
					continue;
				}
				const dueAt = row.nextDueAt.toISOString();
				if (
					row.assignedMemberId !== callerId ||
					!isDueWithin(dueAt, period, auth.wg.timeZone) ||
					!active.has(toMemberId) ||
					getAbsentMemberIds(periods, auth.wg.timeZone, row.nextDueAt.getTime()).includes(
						toMemberId,
					)
				) {
					continue;
				}
				const [updated] = await tx
					.update(chores)
					.set({
						assignedMemberId: toMemberId,
						// A new assignee starts with a fresh reminder throttle.
						lastReminderAt: null,
						updatedAt: sql`greatest(clock_timestamp(), ${chores.updatedAt} + interval '1 millisecond')`,
					})
					.where(and(eq(chores.id, row.id), eq(chores.wgId, wgId)))
					.returning();
				if (!updated) continue;
				await closeChoreSwapRequest(tx, wgId, row.id, callerId);
				handedOver.push(row.id);
				changed.push(updated);
			}
			return { handedOver, changed };
		});
		if (!written) return notFound('absence_not_found');

		const told = new Set<string>();
		for (const chore of written.changed.sort(
			(a, b) => a.nextDueAt.getTime() - b.nextDueAt.getTime(),
		)) {
			// One push per person, for the first chore that falls due.
			const first = chore.assignedMemberId !== null && !told.has(chore.assignedMemberId);
			if (chore.assignedMemberId) told.add(chore.assignedMemberId);
			await recordAuditEvent({
				wgId,
				memberId: callerId,
				eventType: 'chore.updated',
				entityType: 'chore',
				entityId: chore.id,
				actorName: auth.member.name,
				metadata: {
					title: chore.title,
					nextDueAt: chore.nextDueAt.toISOString(),
					assignedMemberId: chore.assignedMemberId,
					intervalDays: chore.intervalDays,
					recurrenceType: chore.recurrenceType,
				},
			});
			// As on an edit: handing over a chore that is due soon needs a push.
			if (first && chore.assignedMemberId && chore.nextDueAt.getTime() <= Date.now() + MS_PER_DAY) {
				await dispatchNotificationSafely({
					wg: auth.wg,
					event: 'chore.due',
					payload: {
						title: chore.title,
						choreId: chore.id,
						nextDueAt: chore.nextDueAt.toISOString(),
					},
					targetMemberIds: [chore.assignedMemberId],
				});
			}
		}
		return NextResponse.json({
			handedOver: written.handedOver,
			skipped: [...targets.keys()].filter((choreId) => !written.handedOver.includes(choreId)),
		});
	},
);
