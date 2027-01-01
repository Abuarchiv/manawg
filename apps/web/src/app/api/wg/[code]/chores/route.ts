import { and, asc, desc, eq, getTableColumns, gte, sql } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { recordAuditEvent } from '@/core/audit';
import {
	announcements,
	CHORE_RECURRENCE_TYPES,
	choreCompletions,
	chores,
	db,
	wgMembers,
} from '@/core/db';
import { bodyCodec, rejectWrite, withIdempotentWrite } from '@/core/db/idempotent-write';
import { lockActiveMember } from '@/core/db/member-departure';
import { textAuthor } from '@/core/db/text-author';
import { TransactionAbort } from '@/core/db/transaction';
import { requireWgMember } from '@/core/guards/require-wg-member';
import { withWgRoute } from '@/core/guards/with-wg-route';
import { badRequest, rateLimitResponse, serverError } from '@/core/http/api-errors';
import { parseBody } from '@/core/http/parse-body';
import { readIdempotencyKey, setReplayWarning } from '@/core/idempotency-store';
import { dispatchNotificationSafely } from '@/core/notifications/notification-dispatch';
import type { NotificationWarning } from '@/core/notifications/notification-warning';
import { checkRateLimit, wgWriteLimiter } from '@/core/rate-limit';
import { persistWarningOrDrop } from '@/core/replay-warning';
import { dayKeyOf, instantAtWallTimeOrAfterGap } from '@/core/utils/flat-day';
import { MS_PER_DAY } from '@/core/utils/time';
import { weekStartOf } from '@/core/utils/week-start';
import { isRecurringAnchorAllowed } from '@/core/validators/recurring-due-date';
import { computeOpenGapsByMember } from '@/features/chores/chore-fairness';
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
import { computeNextDueAt } from '@/features/chores/chore-recurrence';
import { weekdayIndex } from '@/features/chores/chore-week';
import { choreDueAtSchema } from '@/features/chores/server/chore-due-at-schema';
import { choreSwapPath } from '@/features/chores/server/resolve-swap-request';

/** Longest monthly rhythm plus slack for month-length clamping. */
const CHORE_ANCHOR_MAX_LEAD_DAYS = CHORE_INTERVAL_MAX_MONTHS * 31 + 1;

type ChoreCreateResponseBody = { chore: unknown; warning: NotificationWarning };

const choreCreateCodec = bodyCodec(
	(body): body is ChoreCreateResponseBody =>
		body !== null && typeof body === 'object' && 'chore' in body,
);

const createChoreSchema = z
	.object({
		title: z.string().trim().min(CHORE_TITLE_MIN).max(CHORE_TITLE_MAX),
		intervalDays: z.number().int().min(CHORE_INTERVAL_MIN).optional().default(7),
		// z.enum requires a mutable tuple; spread the readonly schema constant.
		recurrenceType: z
			.enum([...CHORE_RECURRENCE_TYPES])
			.optional()
			.default('days'),
		// z.enum requires a mutable tuple; spread the readonly schema constant.
		scheduleMode: z
			.enum([...CHORE_SCHEDULE_MODES])
			.optional()
			.default('floating'),
		notes: choreNotesSchema.optional(),
		effort: z.number().int().min(CHORE_EFFORT_MIN).max(CHORE_EFFORT_MAX).optional().default(1),
		assignedMemberId: z.string().uuid().optional().nullable(),
		nextDueAt: choreDueAtSchema.optional(),
		/** Unclamped cadence start of a chore queued offline; sent with its fixed first due date. */
		anchorAt: z.string().datetime({ offset: true }).optional(),
	})
	.superRefine((data, ctx) => {
		const cap =
			data.recurrenceType === 'months' ? CHORE_INTERVAL_MAX_MONTHS : CHORE_INTERVAL_MAX_DAYS;
		if (data.intervalDays > cap) {
			ctx.addIssue({
				code: 'too_big',
				maximum: cap,
				inclusive: true,
				origin: 'number',
				path: ['intervalDays'],
				message: `intervalDays must be <= ${cap} for recurrenceType=${data.recurrenceType}`,
			});
		}
	});

/** A full month back, so that the count does not start at zero on the first. */
const RECENT_DAYS = 30;

export const GET = withWgRoute('chores GET', async (req, { code }) => {
	const auth = await requireWgMember(req, code);
	if (!auth.ok) return auth.response;
	const { id: wgId, timeZone } = auth.wg;
	const items = await db
		.select({ ...getTableColumns(chores), authorMemberId: textAuthor('chore') })
		.from(chores)
		.where(eq(chores.wgId, wgId))
		.orderBy(asc(chores.nextDueAt), asc(chores.createdAt), asc(chores.id));

	if (items.length === 0) {
		return NextResponse.json({ chores: [] });
	}

	const now = Date.now();
	const today = dayKeyOf(new Date(now), timeZone);
	const recentStart = new Date(now - RECENT_DAYS * MS_PER_DAY);
	const startOf = (day: string) => instantAtWallTimeOrAfterGap(day, 0, timeZone) ?? new Date(now);
	const monthStart = startOf(`${today.slice(0, 7)}-01`);
	// From Monday at the latest: native apps up to 1.2.0 show that week in every flat.
	const daysBefore = Math.max(weekdayIndex(today, weekStartOf(auth.wg)), weekdayIndex(today));
	const firstDay = new Date(Date.parse(`${today}T12:00:00Z`) - daysBefore * MS_PER_DAY);
	const weekStart = startOf(firstDay.toISOString().slice(0, 10));
	// Only the latest completion per chore, this week's completions and the recent per-member
	// counts are returned, so load exactly that instead of the full history. The
	// (chore_id, completed_at) index serves the DISTINCT ON; counts keep the
	// previous key order (most recent completer first). Completions are joined by WG instead of
	// `inArray(choreIds)`: one bind parameter per chore would exceed PostgreSQL's 65,535 limit.
	const [latestRows, weekCompletions, countRows, swapRows] = await Promise.all([
		db
			.selectDistinctOn([choreCompletions.choreId], {
				choreId: choreCompletions.choreId,
				completedAt: choreCompletions.completedAt,
				completedByName: wgMembers.name,
			})
			.from(choreCompletions)
			.innerJoin(chores, eq(chores.id, choreCompletions.choreId))
			.innerJoin(wgMembers, eq(wgMembers.id, choreCompletions.completedByMemberId))
			.where(eq(chores.wgId, wgId))
			.orderBy(choreCompletions.choreId, desc(choreCompletions.completedAt)),
		db
			.select({
				choreId: choreCompletions.choreId,
				completedAt: choreCompletions.completedAt,
				completedByName: wgMembers.name,
			})
			.from(choreCompletions)
			.innerJoin(chores, eq(chores.id, choreCompletions.choreId))
			.innerJoin(wgMembers, eq(wgMembers.id, choreCompletions.completedByMemberId))
			.where(and(eq(chores.wgId, wgId), gte(choreCompletions.completedAt, weekStart)))
			.orderBy(asc(choreCompletions.completedAt)),
		db
			.select({
				memberId: choreCompletions.completedByMemberId,
				recent: sql<number>`count(*) filter (where ${gte(choreCompletions.completedAt, recentStart)})::int`,
				month: sql<number>`count(*) filter (where ${gte(choreCompletions.completedAt, monthStart)})::int`,
			})
			.from(choreCompletions)
			.innerJoin(chores, eq(chores.id, choreCompletions.choreId))
			.where(
				and(
					eq(chores.wgId, wgId),
					gte(choreCompletions.completedAt, recentStart < monthStart ? recentStart : monthStart),
				),
			)
			.groupBy(choreCompletions.completedByMemberId)
			.orderBy(sql`max(${choreCompletions.completedAt}) desc`),
		db
			.select({ sourcePath: announcements.sourcePath })
			.from(announcements)
			.where(
				and(
					eq(announcements.wgId, wgId),
					eq(announcements.status, 'open'),
					eq(announcements.source, 'chore_swap'),
				),
			),
	]);

	const latestCompletionByChore = new Map<string, { completedAt: Date; completedByName: string }>();
	for (const row of latestRows) {
		latestCompletionByChore.set(row.choreId, {
			completedAt: row.completedAt,
			completedByName: row.completedByName,
		});
	}

	const recentCompletions: Record<string, number> = {};
	const monthCompletions: Record<string, number> = {};
	for (const { memberId, recent, month } of countRows) {
		if (recent > 0) recentCompletions[memberId] = recent;
		if (month > 0) monthCompletions[memberId] = month;
	}

	const swapPaths = new Set(swapRows.map((row) => row.sourcePath));

	const openGapsByMember = computeOpenGapsByMember(
		items.map((item) => ({
			assignedMemberId: item.assignedMemberId,
			nextDueAt: item.nextDueAt.toISOString(),
		})),
		timeZone,
		now,
	);

	return NextResponse.json({
		recentCompletions,
		// Still read by the native app.
		monthCompletions,
		weekCompletions,
		chores: items.map((item) => {
			const latest = latestCompletionByChore.get(item.id) ?? null;
			return {
				...item,
				lastCompletedAt: latest?.completedAt ?? null,
				lastCompletedByName: latest?.completedByName ?? null,
				swapRequested: swapPaths.has(choreSwapPath(item.id)),
				openGapCountForAssignee: item.assignedMemberId
					? (openGapsByMember.get(item.assignedMemberId) ?? 0)
					: 0,
			};
		}),
	});
});

export const POST = withWgRoute('chores POST', async (req, { code }) => {
	const parsed = await parseBody(req, createChoreSchema, {
		fieldErrors: {
			title: 'title_invalid',
			intervalDays: 'interval_invalid',
			recurrenceType: 'recurrence_type_invalid',
			notes: 'notes_invalid',
			assignedMemberId: 'member_id_invalid',
			nextDueAt: 'due_date_invalid',
			anchorAt: 'due_date_invalid',
		},
	});
	if (!parsed.ok) return parsed.response;

	const {
		title,
		intervalDays,
		recurrenceType,
		scheduleMode,
		notes = null,
		effort,
		assignedMemberId = null,
		nextDueAt: nextDueAtStr,
		anchorAt: anchorAtStr,
	} = parsed.data;
	if (
		anchorAtStr !== undefined &&
		!(
			nextDueAtStr &&
			isRecurringAnchorAllowed(anchorAtStr, nextDueAtStr, CHORE_ANCHOR_MAX_LEAD_DAYS)
		)
	) {
		return badRequest('due_date_invalid');
	}
	const auth = await requireWgMember(req, code);
	if (!auth.ok) return auth.response;
	const wg = auth.wg;
	const createdAt = new Date();
	const nextDueAt = nextDueAtStr
		? new Date(nextDueAtStr)
		: // Months-based chores are first due today + N months (not today + 30N days), the
			// cadence the completion handler uses later. See chore-recurrence.ts.
			computeNextDueAt(createdAt, intervalDays, createdAt, wg.timeZone, recurrenceType);
	// Store the unclamped cadence anchor: a monthly chore created on 31.01 is
	// first due 28.02 but must keep day 31 for 31.03, 30.04, …
	const anchorAt = anchorAtStr ? new Date(anchorAtStr) : nextDueAtStr ? nextDueAt : createdAt;
	const member = auth.member;
	const key = readIdempotencyKey(req);
	const scope = `chores-create:${wg.id}:${member.memberId}`;

	const createChore = () =>
		withIdempotentWrite(
			{
				scope,
				key,
				codec: choreCreateCodec,
				completeFailureCode: 'idempotency_response_write_failed',
				prepare: async () => {
					const limited = rateLimitResponse(
						await checkRateLimit(wgWriteLimiter, `chore:${wg.id}:${member.memberId}`),
					);
					if (limited) return { stop: limited };
					return { input: undefined };
				},
			},
			async (tx) => {
				// A chore may only be assigned to an active member, never to someone who moved out;
				// the lock holds until commit so a move-out cannot slip in before the insert.
				if (assignedMemberId && !(await lockActiveMember(tx, wg.id, assignedMemberId))) {
					return rejectWrite(badRequest('member_not_in_wg'));
				}
				const [chore] = await tx
					.insert(chores)
					.values({
						wgId: wg.id,
						title,
						intervalDays,
						recurrenceType,
						scheduleMode,
						notes,
						effort,
						assignedMemberId,
						nextDueAt,
						anchorAt,
					})
					.returning();
				if (!chore) throw new TransactionAbort('insert_failed');
				const body: ChoreCreateResponseBody = { chore, warning: null };
				return { status: 200, body, context: chore };
			},
		);
	let result: Awaited<ReturnType<typeof createChore>>;
	try {
		result = await createChore();
	} catch (err) {
		if (err instanceof TransactionAbort) return serverError(err.code);
		throw err;
	}
	if (result.kind === 'stopped') return result.response;
	if (result.kind === 'replayed' || !result.context) {
		return NextResponse.json(result.body, { status: result.status });
	}
	if ('rejected' in result.context) return result.context.rejected;
	const chore = result.context;
	await recordAuditEvent({
		wgId: wg.id,
		memberId: member.memberId,
		eventType: 'chore.created',
		entityType: 'chore',
		entityId: chore.id,
		actorName: member.name,
		metadata: {
			title: chore.title,
			intervalDays: chore.intervalDays,
			recurrenceType: chore.recurrenceType,
			scheduleMode: chore.scheduleMode,
			assignedMemberId: chore.assignedMemberId,
			nextDueAt: chore.nextDueAt,
		},
	});
	let warning: NotificationWarning = null;
	// Assigning a chore to yourself needs no push; handing a due chore to someone else does.
	if (
		assignedMemberId &&
		assignedMemberId !== member.memberId &&
		nextDueAt.getTime() <= Date.now() + MS_PER_DAY
	) {
		({ warning } = await dispatchNotificationSafely({
			wg,
			event: 'chore.due',
			payload: { title, choreId: chore.id, nextDueAt: nextDueAt.toISOString() },
			targetMemberIds: [assignedMemberId],
		}));
	}
	if (key && warning !== null) {
		const target = {
			match: [{ path: ['chore', 'id'], equals: chore.id }],
			warningPath: ['warning'],
			replaces: [null],
		};
		warning = await persistWarningOrDrop('[chores POST]', warning, (w) =>
			setReplayWarning(scope, key, target, w),
		);
	}
	const responseBody: ChoreCreateResponseBody = { chore, warning };
	return NextResponse.json(responseBody);
});
