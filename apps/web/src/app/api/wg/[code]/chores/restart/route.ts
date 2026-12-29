import { and, eq, inArray, sql } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { recordAuditEvent } from '@/core/audit';
import { chores } from '@/core/db';
import { withTransaction } from '@/core/db/transaction';
import { requireWgMember } from '@/core/guards/require-wg-member';
import { withWgRoute } from '@/core/guards/with-wg-route';
import { badRequest, rateLimitResponse } from '@/core/http/api-errors';
import { parseBody } from '@/core/http/parse-body';
import { checkRateLimit, wgWriteLimiter } from '@/core/rate-limit';
import { dayKeyOf } from '@/core/utils/flat-day';
import { buildChorePatchUpdate } from '@/features/chores/chore-patch';
import { choreDueAtSchema } from '@/features/chores/server/chore-due-at-schema';
import { dayFromToday, SPREAD_DAYS } from '@/features/chores/starter-plan';

const CHORES_MAX = 100;

const restartSchema = z.object({
	chores: z
		.array(
			z.object({
				id: z.string().uuid(),
				expectedNextDueAt: z.string().datetime({ offset: true }),
				nextDueAt: choreDueAtSchema,
			}),
		)
		.min(1)
		.max(CHORES_MAX),
});

/**
 * Moves overdue chores to new dates in one go, without completions. A chore that was done or
 * edited meanwhile is skipped; one that already has its new date counts as moved.
 */
export const POST = withWgRoute('chores restart POST', async (req, { code }) => {
	const parsed = await parseBody(req, restartSchema, {
		fieldErrors: { chores: 'due_date_invalid' },
	});
	if (!parsed.ok) return parsed.response;
	const auth = await requireWgMember(req, code);
	if (!auth.ok) return auth.response;
	const { id: wgId, timeZone } = auth.wg;

	const now = new Date();
	const today = dayKeyOf(now, timeZone);
	const lastDay = dayFromToday(SPREAD_DAYS - 1, now, timeZone);
	const requested = new Map(parsed.data.chores.map((item) => [item.id, item]));
	for (const { nextDueAt } of requested.values()) {
		const day = dayKeyOf(new Date(nextDueAt), timeZone);
		if (day < today || day > lastDay) return badRequest('due_date_invalid');
	}
	const limited = rateLimitResponse(
		await checkRateLimit(wgWriteLimiter, `chore:${wgId}:${auth.member.memberId}`),
	);
	if (limited) return limited;

	const { moved, changed } = await withTransaction(async (tx) => {
		const rows = await tx
			.select()
			.from(chores)
			.where(and(eq(chores.wgId, wgId), inArray(chores.id, [...requested.keys()])))
			.orderBy(chores.id)
			.for('update');
		const moved: string[] = [];
		const changed: Array<typeof chores.$inferSelect> = [];
		for (const row of rows) {
			const item = requested.get(row.id);
			if (!item) continue;
			const stored = row.nextDueAt.getTime();
			if (stored === Date.parse(item.nextDueAt)) {
				moved.push(row.id);
				continue;
			}
			if (
				stored !== Date.parse(item.expectedNextDueAt) ||
				dayKeyOf(row.nextDueAt, timeZone) >= today
			) {
				continue;
			}
			const [updated] = await tx
				.update(chores)
				.set({
					...buildChorePatchUpdate(row, { nextDueAt: item.nextDueAt }).update,
					updatedAt: sql`greatest(clock_timestamp(), ${chores.updatedAt} + interval '1 millisecond')`,
				})
				.where(and(eq(chores.id, row.id), eq(chores.wgId, wgId)))
				.returning();
			if (!updated) continue;
			moved.push(row.id);
			changed.push(updated);
		}
		return { moved, changed };
	});

	for (const chore of changed) {
		await recordAuditEvent({
			wgId,
			memberId: auth.member.memberId,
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
	}
	return NextResponse.json({
		moved,
		skipped: [...requested.keys()].filter((id) => !moved.includes(id)),
	});
});
