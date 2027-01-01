import { and, eq } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { recordAuditEvent } from '@/core/audit';
import { choreCompletions, chores, db } from '@/core/db';
import { bodyCodec, withIdempotentWrite } from '@/core/db/idempotent-write';
import { type DbTransaction, TransactionAbort } from '@/core/db/transaction';
import { UUID_PATTERN } from '@/core/guards/api-auth';
import { requireWgMember } from '@/core/guards/require-wg-member';
import { withWgRoute } from '@/core/guards/with-wg-route';
import {
	badRequest,
	conflict,
	HTTP,
	notFound,
	rateLimitResponse,
	serverError,
} from '@/core/http/api-errors';
import { readIdempotencyKey } from '@/core/idempotency-store';
import { logApiError } from '@/core/infra/observability';
import { checkRateLimit, wgWriteLimiter } from '@/core/rate-limit';
import {
	type AdvancePlan,
	advanceChore,
	type ChoreSnapshot,
	planAdvance,
	readExpectedOccurrence,
} from '@/features/chores/server/chore-advance';

/** What `complete/undo` needs to put the chore back: the completion and the state before it. */
type ChoreCompleteResponseBody = {
	chore: unknown;
	completion?: {
		id: string;
		previous: { nextDueAt: string; assignedMemberId: string | null; anchorAt: string };
	};
};

const choreCompleteCodec = bodyCodec(
	(body): body is ChoreCompleteResponseBody =>
		body !== null && typeof body === 'object' && !Array.isArray(body) && 'chore' in body,
);

type CompletionPlan = AdvancePlan;

/**
 * Advance the chore and record the completion as one unit: chore-fairness.ts counts
 * completions, so a rotation committed without its completion row would undercount that person
 * forever. Losing the compare-and-set to a concurrent completion or edit is a normal outcome
 * that commits nothing.
 */
async function writeCompletion(
	tx: DbTransaction,
	c: ChoreSnapshot,
	plan: CompletionPlan,
	completedBy: string,
) {
	const { updated, nextAssigned } = await advanceChore(tx, c, plan, completedBy);
	if (!updated) {
		return { status: HTTP.CONFLICT, body: null, context: { raced: true as const } };
	}
	const [completion] = await tx
		.insert(choreCompletions)
		.values({ choreId: c.id, completedByMemberId: completedBy, completedAt: plan.at })
		.returning({ id: choreCompletions.id });
	if (!completion) throw new TransactionAbort('completion_insert_failed');
	const body: ChoreCompleteResponseBody = {
		chore: updated,
		completion: {
			id: completion.id,
			previous: {
				nextDueAt: c.nextDueAt.toISOString(),
				assignedMemberId: c.assignedMemberId,
				anchorAt: c.anchorAt.toISOString(),
			},
		},
	};
	return { status: 200, body, context: { nextAssigned } };
}

export const POST = withWgRoute<{ id: string }>(
	'chore complete POST',
	async (req, { code, id }) => {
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
		// completedBy is always the authenticated caller; body-supplied attribution is ignored.
		const completedBy = auth.member.memberId;
		let writing = false;

		// A stored completion replays before the body is checked: once the first attempt
		// advanced the chore, its expected occurrence does not match anymore.
		const complete = () =>
			withIdempotentWrite(
				{
					scope: `chores-complete:${c.wgId}:${completedBy}:${c.id}`,
					key: readIdempotencyKey(req),
					codec: choreCompleteCodec,
					completeFailureCode: 'idempotency_response_write_failed',
					prepare: async () => {
						const occurrence = await readExpectedOccurrence(req, c);
						if ('response' in occurrence) return { stop: occurrence.response };
						const limited = rateLimitResponse(
							await checkRateLimit(wgWriteLimiter, `chore:${c.wgId}:${completedBy}`),
						);
						if (limited) return { stop: limited };
						return { input: await planAdvance(c, occurrence.tapAt, auth.wg.timeZone) };
					},
				},
				(tx, plan: CompletionPlan) => {
					writing = true;
					return writeCompletion(tx, c, plan, completedBy);
				},
			);
		let result: Awaited<ReturnType<typeof complete>>;
		try {
			result = await complete();
		} catch (err) {
			// Anything else (lock timeout, failed COMMIT) goes to withWgRoute for its 503 mapping.
			if (!writing || !(err instanceof TransactionAbort)) throw err;
			logApiError('[chore complete POST] completion insert failed', err);
			return serverError(err.code);
		}
		if (result.kind === 'stopped') return result.response;
		if (result.kind === 'replayed' || !result.context) {
			return NextResponse.json(result.body, { status: result.status });
		}
		if ('raced' in result.context) {
			// A concurrent DELETE also loses the compare-and-set: report it as gone, not done.
			const [stillThere] = await db
				.select({ id: chores.id })
				.from(chores)
				.where(eq(chores.id, c.id))
				.limit(1);
			return stillThere ? conflict('chore_already_completed') : notFound('chore_not_found');
		}

		await recordAuditEvent({
			wgId: c.wgId,
			memberId: completedBy,
			eventType: 'chore.completed',
			entityType: 'chore',
			entityId: c.id,
			actorName: auth.member.name,
			metadata: { title: c.title, nextAssignedMemberId: result.context.nextAssigned },
		});
		return NextResponse.json(result.body, { status: result.status });
	},
);
