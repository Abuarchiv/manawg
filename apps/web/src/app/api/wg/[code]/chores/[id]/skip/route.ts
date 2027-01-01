import { and, eq } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { recordAuditEvent } from '@/core/audit';
import { chores, db } from '@/core/db';
import { bodyCodec, withIdempotentWrite } from '@/core/db/idempotent-write';
import { UUID_PATTERN } from '@/core/guards/api-auth';
import { requireWgMember } from '@/core/guards/require-wg-member';
import { withWgRoute } from '@/core/guards/with-wg-route';
import { badRequest, conflict, HTTP, notFound, rateLimitResponse } from '@/core/http/api-errors';
import { readIdempotencyKey } from '@/core/idempotency-store';
import { checkRateLimit, wgWriteLimiter } from '@/core/rate-limit';
import {
	type AdvancePlan,
	advanceChore,
	planAdvance,
	readExpectedOccurrence,
} from '@/features/chores/server/chore-advance';

type ChoreSkipResponseBody = { chore: unknown };

const choreSkipCodec = bodyCodec(
	(body): body is ChoreSkipResponseBody =>
		body !== null && typeof body === 'object' && !Array.isArray(body) && 'chore' in body,
);

/**
 * Skips the current round of a chore (holiday, guests, renovation): the due date moves on by one
 * interval and the chore rotates to the next member exactly as a completion would, but nobody is
 * credited with work that was not done, so no completion row is written.
 */
export const POST = withWgRoute<{ id: string }>('chore skip POST', async (req, { code, id }) => {
	if (!UUID_PATTERN.test(id)) return badRequest('id_invalid');
	const auth = await requireWgMember(req, code);
	if (!auth.ok) return auth.response;
	const [c] = await db
		.select({
			id: chores.id,
			wgId: chores.wgId,
			intervalDays: chores.intervalDays,
			recurrenceType: chores.recurrenceType,
			scheduleMode: chores.scheduleMode,
			title: chores.title,
			assignedMemberId: chores.assignedMemberId,
			nextDueAt: chores.nextDueAt,
			anchorAt: chores.anchorAt,
		})
		.from(chores)
		.where(and(eq(chores.id, id), eq(chores.wgId, auth.wg.id)))
		.limit(1);
	if (!c) return notFound('chore_not_found');
	const skippedBy = auth.member.memberId;

	// A stored answer replays before the body is checked: once the first attempt advanced the
	// chore, its expected occurrence does not match anymore.
	const result = await withIdempotentWrite(
		{
			scope: `chores-skip:${c.wgId}:${skippedBy}:${c.id}`,
			key: readIdempotencyKey(req),
			codec: choreSkipCodec,
			completeFailureCode: 'idempotency_response_write_failed',
			prepare: async () => {
				const occurrence = await readExpectedOccurrence(req, c);
				if ('response' in occurrence) return { stop: occurrence.response };
				const limited = rateLimitResponse(
					await checkRateLimit(wgWriteLimiter, `chore:${c.wgId}:${skippedBy}`),
				);
				if (limited) return { stop: limited };
				// A skip happens now: the tap time of a queued completion has no counterpart here.
				return { input: await planAdvance(c, null, auth.wg.timeZone) };
			},
		},
		async (tx, plan: AdvancePlan) => {
			const { updated, nextAssigned } = await advanceChore(tx, c, plan, skippedBy);
			if (!updated) return { status: HTTP.CONFLICT, body: null, context: { raced: true as const } };
			const body: ChoreSkipResponseBody = { chore: updated };
			return { status: 200, body, context: { nextAssigned } };
		},
	);
	if (result.kind === 'stopped') return result.response;
	if (result.kind === 'replayed' || !result.context) {
		return NextResponse.json(result.body, { status: result.status });
	}
	if ('raced' in result.context) {
		// A concurrent DELETE also loses the compare-and-set: report it as gone, not skipped.
		const [stillThere] = await db
			.select({ id: chores.id })
			.from(chores)
			.where(eq(chores.id, c.id))
			.limit(1);
		return stillThere ? conflict('chore_occurrence_changed') : notFound('chore_not_found');
	}
	await recordAuditEvent({
		wgId: c.wgId,
		memberId: skippedBy,
		eventType: 'chore.skipped',
		entityType: 'chore',
		entityId: c.id,
		actorName: auth.member.name,
		metadata: { title: c.title, nextAssignedMemberId: result.context.nextAssigned },
	});
	return NextResponse.json(result.body, { status: result.status });
});
