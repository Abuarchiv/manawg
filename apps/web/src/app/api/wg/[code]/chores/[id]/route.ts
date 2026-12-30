import { and, eq, type SQL, sql } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { recordAuditEvent } from '@/core/audit';
import type { ChoreRecurrenceType, ChoreScheduleMode } from '@/core/db';
import { CHORE_RECURRENCE_TYPES, chores, db } from '@/core/db';
import { lockActiveMember } from '@/core/db/member-departure';
import { rowHoldsPatch } from '@/core/db/row-holds-patch';
import { withTransaction } from '@/core/db/transaction';
import { isWgAdmin } from '@/core/guards/admin';
import { UUID_PATTERN } from '@/core/guards/api-auth';
import { requireWgMember } from '@/core/guards/require-wg-member';
import { withWgRoute } from '@/core/guards/with-wg-route';
import {
	badRequest,
	conflict,
	forbidden,
	notFound,
	rateLimitResponse,
} from '@/core/http/api-errors';
import { parseBody } from '@/core/http/parse-body';
import { dispatchNotificationSafely } from '@/core/notifications/notification-dispatch';
import { checkRateLimit, wgWriteLimiter } from '@/core/rate-limit';
import { MS_PER_DAY } from '@/core/utils/time';
import {
	CHORE_EFFORT_MAX,
	CHORE_EFFORT_MIN,
	CHORE_INTERVAL_MAX_DAYS,
	CHORE_INTERVAL_MAX_MONTHS,
	CHORE_INTERVAL_MIN,
	CHORE_SCHEDULE_MODES,
	CHORE_TITLE_MAX,
	CHORE_TITLE_MIN,
} from '@/features/chores/chore-limits';
import { choreNotesSchema } from '@/features/chores/chore-notes';
import { buildChorePatchUpdate } from '@/features/chores/chore-patch';
import { choreDueAtSchema } from '@/features/chores/server/chore-due-at-schema';
import {
	closeChoreSwapRequest,
	reopenChoreSwapRequest,
	resolveChoreSwapRequest,
} from '@/features/chores/server/resolve-swap-request';

const patchSchema = z
	.object({
		title: z.string().trim().min(CHORE_TITLE_MIN).max(CHORE_TITLE_MAX).optional(),
		assignedMemberId: z.string().uuid().nullable().optional(),
		nextDueAt: choreDueAtSchema.optional(),
		intervalDays: z.number().int().min(CHORE_INTERVAL_MIN).optional(),
		// z.enum requires a mutable tuple; spread the readonly schema constant.
		recurrenceType: z.enum([...CHORE_RECURRENCE_TYPES]).optional(),
		scheduleMode: z.enum([...CHORE_SCHEDULE_MODES]).optional(),
		// `null` or an empty text clears the notes.
		notes: choreNotesSchema.optional(),
		effort: z.number().int().min(CHORE_EFFORT_MIN).max(CHORE_EFFORT_MAX).optional(),
		// The version the editor was opened on; a newer one means someone saved meanwhile.
		expectedUpdatedAt: z.string().datetime({ offset: true }).optional(),
		// `false` for all but one of several chores handed to the same person in one go.
		notify: z.boolean().optional(),
		// Undoing a take-over: whoever asked for a swap is asking again.
		reopenSwapRequest: z.boolean().optional(),
	})
	.superRefine((data, ctx) => {
		// Only validate the interval cap when intervalDays is being changed;
		// recurrenceType-only updates inherit the existing intervalDays.
		if (data.intervalDays === undefined) return;
		// Use the most permissive cap if recurrenceType is not provided in the
		// patch (the existing column value may be either). The cap mainly
		// guards against absurd values like intervalDays=999999.
		const cap =
			data.recurrenceType === 'months' ? CHORE_INTERVAL_MAX_MONTHS : CHORE_INTERVAL_MAX_DAYS;
		if (data.intervalDays > cap) {
			ctx.addIssue({
				code: 'too_big',
				maximum: cap,
				inclusive: true,
				origin: 'number',
				path: ['intervalDays'],
				message: `intervalDays must be <= ${cap}`,
			});
		}
	});

export const GET = withWgRoute<{ id: string }>('chores GET id', async (req, { code, id }) => {
	if (!UUID_PATTERN.test(id)) return badRequest('id_invalid');
	const auth = await requireWgMember(req, code);
	if (!auth.ok) return auth.response;
	const rows = await db
		.select()
		.from(chores)
		.where(and(eq(chores.id, id), eq(chores.wgId, auth.wg.id)))
		.limit(1);
	const chore = rows[0];
	if (!chore) return notFound('chore_not_found');
	return NextResponse.json({ chore });
});

export const PATCH = withWgRoute<{ id: string }>('chores PATCH', async (req, { code, id }) => {
	if (!UUID_PATTERN.test(id)) return badRequest('id_invalid');

	const parsed = await parseBody(req, patchSchema, {
		fieldErrors: {
			title: 'title_invalid',
			assignedMemberId: 'member_id_invalid',
			nextDueAt: 'due_date_invalid',
			intervalDays: 'interval_invalid',
			recurrenceType: 'recurrence_type_invalid',
			notes: 'notes_invalid',
			expectedUpdatedAt: 'expected_state_invalid',
		},
	});
	if (!parsed.ok) return parsed.response;
	const auth = await requireWgMember(req, code);
	if (!auth.ok) return auth.response;
	const wgId = auth.wg.id;

	const limited = rateLimitResponse(
		await checkRateLimit(wgWriteLimiter, `chore:${wgId}:${auth.member.memberId}`),
	);
	if (limited) return limited;

	const cadenceChanged =
		parsed.data.intervalDays !== undefined || parsed.data.recurrenceType !== undefined;
	const needsCurrentChore = cadenceChanged || parsed.data.nextDueAt !== undefined;
	let currentChore: {
		intervalDays: number;
		recurrenceType: ChoreRecurrenceType;
		nextDueAt: Date;
	} | null = null;
	if (needsCurrentChore) {
		const existing = await db
			.select({
				intervalDays: chores.intervalDays,
				recurrenceType: chores.recurrenceType,
				nextDueAt: chores.nextDueAt,
			})
			.from(chores)
			.where(and(eq(chores.id, id), eq(chores.wgId, wgId)))
			.limit(1);
		const row = existing[0];
		if (!row) return notFound('chore_not_found');
		currentChore = row;
	}
	const recurrencePatch = currentChore ? buildChorePatchUpdate(currentChore, parsed.data) : null;
	if (cadenceChanged && recurrencePatch && !recurrencePatch.validCadence) {
		return badRequest('interval_invalid');
	}

	const update: {
		title?: string;
		assignedMemberId?: string | null;
		nextDueAt?: Date;
		anchorAt?: Date;
		intervalDays?: number;
		recurrenceType?: ChoreRecurrenceType;
		scheduleMode?: ChoreScheduleMode;
		notes?: string | null;
		effort?: number;
		lastReminderAt?: SQL;
		updatedAt: SQL;
	} = {
		updatedAt: sql`greatest(clock_timestamp(), ${chores.updatedAt} + interval '1 millisecond')`,
	};
	if (recurrencePatch) Object.assign(update, recurrencePatch.update);
	if (parsed.data.title !== undefined) update.title = parsed.data.title;
	if (parsed.data.scheduleMode !== undefined) update.scheduleMode = parsed.data.scheduleMode;
	if (parsed.data.notes !== undefined) update.notes = parsed.data.notes;
	if (parsed.data.effort !== undefined) update.effort = parsed.data.effort;
	if (parsed.data.assignedMemberId !== undefined) {
		const nextAssignee = parsed.data.assignedMemberId;
		update.assignedMemberId = nextAssignee;
		// A new assignee starts with a fresh reminder throttle, as on completion
		// and move-out; re-saving the same assignee keeps it.
		update.lastReminderAt = sql`case when ${chores.assignedMemberId} is distinct from ${nextAssignee}::uuid then null else ${chores.lastReminderAt} end`;
	}

	const expectedVersion = parsed.data.expectedUpdatedAt
		? sql`date_trunc('milliseconds', ${chores.updatedAt}) = ${new Date(parsed.data.expectedUpdatedAt)}`
		: undefined;
	const currentMatch = currentChore
		? and(
				eq(chores.intervalDays, currentChore.intervalDays),
				eq(chores.recurrenceType, currentChore.recurrenceType),
				eq(chores.nextDueAt, currentChore.nextDueAt),
			)
		: undefined;
	// The chore and the swap request it answers change together: a failure in between would
	// leave an open request that no retry could ever close.
	const written = await withTransaction(async (tx) => {
		// Locked first, as move-out does: the new assignee cannot leave before this commits.
		if (
			parsed.data.assignedMemberId &&
			!(await lockActiveMember(tx, wgId, parsed.data.assignedMemberId))
		) {
			return { rejected: true as const };
		}
		// Read under the row lock that the update below keeps: a request opened by someone who
		// took the chore a moment ago is only answered by a change this transaction really makes.
		const previousAssigneeId =
			parsed.data.assignedMemberId !== undefined
				? ((
						await tx
							.select({ assignedMemberId: chores.assignedMemberId })
							.from(chores)
							.where(and(eq(chores.id, id), eq(chores.wgId, wgId)))
							.limit(1)
							.for('update')
					)[0]?.assignedMemberId ?? null)
				: undefined;
		const [row] = await tx
			.update(chores)
			.set(update)
			.where(and(eq(chores.id, id), eq(chores.wgId, wgId), currentMatch, expectedVersion))
			.returning();
		// An unassigned chore leaves the request open: nobody took it over.
		if (
			row?.assignedMemberId &&
			previousAssigneeId !== undefined &&
			previousAssigneeId !== row.assignedMemberId
		) {
			await closeChoreSwapRequest(tx, wgId, row.id, auth.member.memberId);
			if (parsed.data.reopenSwapRequest && previousAssigneeId === auth.member.memberId) {
				await reopenChoreSwapRequest(tx, wgId, row.id, row.assignedMemberId, auth.member.memberId);
			}
		}
		return { rejected: false as const, updated: row, previousAssigneeId };
	});
	if (written.rejected) return badRequest('member_not_in_wg');
	const { updated, previousAssigneeId } = written;

	if (!updated) {
		if (currentChore || expectedVersion) {
			const [stored] = await db
				.select()
				.from(chores)
				.where(and(eq(chores.id, id), eq(chores.wgId, wgId)))
				.limit(1);
			if (!stored) return notFound('chore_not_found');
			// The retry of a save whose answer got lost finds its own values in place.
			const requested = {
				title: parsed.data.title,
				assignedMemberId: parsed.data.assignedMemberId,
				intervalDays: parsed.data.intervalDays,
				recurrenceType: parsed.data.recurrenceType,
				scheduleMode: parsed.data.scheduleMode,
				notes: parsed.data.notes,
				effort: parsed.data.effort,
				nextDueAt: parsed.data.nextDueAt ? new Date(parsed.data.nextDueAt) : undefined,
			};
			if (rowHoldsPatch(stored, requested)) return NextResponse.json({ chore: stored });
			return conflict('chore_changed');
		}
		return notFound('chore_not_found');
	}
	await recordAuditEvent({
		wgId,
		memberId: auth.member.memberId,
		eventType: 'chore.updated',
		entityType: 'chore',
		entityId: updated.id,
		actorName: auth.member.name,
		metadata: {
			title: updated.title,
			nextDueAt: updated.nextDueAt.toISOString(),
			assignedMemberId: updated.assignedMemberId,
			intervalDays: updated.intervalDays,
			recurrenceType: updated.recurrenceType,
		},
	});
	const assigneeChanged =
		previousAssigneeId !== undefined && previousAssigneeId !== updated.assignedMemberId;
	// Taking over a chore yourself needs no push; handing a due chore to someone else does.
	if (
		assigneeChanged &&
		parsed.data.notify !== false &&
		updated.assignedMemberId &&
		updated.assignedMemberId !== auth.member.memberId &&
		updated.nextDueAt.getTime() <= Date.now() + MS_PER_DAY
	) {
		await dispatchNotificationSafely({
			wg: auth.wg,
			event: 'chore.due',
			payload: {
				title: updated.title,
				choreId: updated.id,
				nextDueAt: updated.nextDueAt.toISOString(),
			},
			targetMemberIds: [updated.assignedMemberId],
		});
	}
	return NextResponse.json({ chore: updated });
});

export const DELETE = withWgRoute<{ id: string }>('chores DELETE', async (req, { code, id }) => {
	if (!UUID_PATTERN.test(id)) return badRequest('id_invalid');
	const auth = await requireWgMember(req, code);
	if (!auth.ok) return auth.response;
	const wgId = auth.wg.id;

	// Any member may edit or reassign a chore; only an admin may remove it from the plan.
	if (!(await isWgAdmin(wgId, auth.member.memberId))) {
		return forbidden('admin_required', 'admin_required');
	}

	const limited = rateLimitResponse(
		await checkRateLimit(wgWriteLimiter, `chore:${wgId}:${auth.member.memberId}`),
	);
	if (limited) return limited;

	const existing = await db
		.select({ title: chores.title })
		.from(chores)
		.where(and(eq(chores.id, id), eq(chores.wgId, wgId)))
		.limit(1);
	const row = existing[0];
	if (!row) return notFound('chore_not_found');

	const [removed] = await db
		.delete(chores)
		.where(and(eq(chores.id, id), eq(chores.wgId, wgId)))
		.returning({ id: chores.id });

	if (!removed) return notFound('chore_not_found');
	await resolveChoreSwapRequest(wgId, id, auth.member.memberId);
	await recordAuditEvent({
		wgId,
		memberId: auth.member.memberId,
		eventType: 'chore.deleted',
		entityType: 'chore',
		entityId: id,
		actorName: auth.member.name,
		metadata: { title: row.title },
	});
	return NextResponse.json({ deleted: removed.id });
});
