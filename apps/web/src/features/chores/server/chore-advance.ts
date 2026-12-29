import 'server-only';
import { and, eq, gte, isNull, sql } from 'drizzle-orm';
import type { NextResponse } from 'next/server';
import { announcements, chores, db, memberAbsences, wgMembers } from '@/core/db';
import { lockActiveMember } from '@/core/db/member-departure';
import type { DbTransaction } from '@/core/db/transaction';
import { UUID_PATTERN } from '@/core/guards/api-auth';
import { badRequest, conflict, unreadableJsonBody } from '@/core/http/api-errors';
import { readJsonLimited } from '@/core/http/read-json';
import { clampTapTime } from '@/core/offline/replay-retention';
import { startOfDay } from '@/core/utils/flat-day';
import { getAbsentMemberIds } from '@/features/chores/absence';
import {
	chooseNextAvailableMember,
	computeOpenGapsByMember,
} from '@/features/chores/chore-fairness';
import { computeNextDueAt, isLateCompletion } from '@/features/chores/chore-recurrence';
import { choreSwapSourcePath } from '@/features/chores/server/resolve-swap-request';

/**
 * Completing and skipping a chore move it to its next occurrence the same way: the next due
 * date and the rotated assignee come from here, and so does the compare-and-set that applies
 * them. Only the completion also writes a `chore_completions` row.
 */
export type ChoreSnapshot = Pick<
	typeof chores.$inferSelect,
	| 'id'
	| 'wgId'
	| 'intervalDays'
	| 'recurrenceType'
	| 'scheduleMode'
	| 'title'
	| 'assignedMemberId'
	| 'nextDueAt'
	| 'anchorAt'
>;

export type AdvancePlan = {
	/** When the occurrence was done or skipped: the client's tap time, or now. */
	at: Date;
	nextDueAt: Date;
	nextAssigned: string | null;
	effectiveAnchor: Date;
};

/**
 * The client sends the occurrence it acts on. Queued actions that carry only the chore id
 * stay a visible conflict and are never reinterpreted as an action on the current one.
 * On success it returns the client's tap time, or null when the body carries none.
 */
export async function readExpectedOccurrence(
	req: Request,
	chore: ChoreSnapshot,
): Promise<{ response: NextResponse } | { tapAt: Date | null }> {
	let raw: unknown;
	try {
		raw = await readJsonLimited(req);
	} catch (err) {
		return { response: unreadableJsonBody(err) };
	}
	const body =
		raw !== null && typeof raw === 'object' && !Array.isArray(raw)
			? (raw as Record<string, unknown>)
			: {};
	const expectedNextDueAt = body.expectedNextDueAt;
	const hasExpectedAssignee = Object.hasOwn(body, 'expectedAssignedMemberId');
	const expectedAssignedMemberId = body.expectedAssignedMemberId;
	if (typeof expectedNextDueAt !== 'string' || !hasExpectedAssignee) {
		return { response: conflict('chore_occurrence_changed') };
	}
	const completedAt = body.completedAt;
	if (
		!Number.isFinite(Date.parse(expectedNextDueAt)) ||
		(expectedAssignedMemberId !== null &&
			(typeof expectedAssignedMemberId !== 'string' ||
				!UUID_PATTERN.test(expectedAssignedMemberId)))
	) {
		return { response: badRequest('expected_occurrence_invalid') };
	}
	if (
		completedAt !== undefined &&
		(typeof completedAt !== 'string' || !Number.isFinite(Date.parse(completedAt)))
	) {
		return { response: badRequest('completed_at_invalid') };
	}
	if (
		Date.parse(expectedNextDueAt) !== chore.nextDueAt.getTime() ||
		expectedAssignedMemberId !== chore.assignedMemberId
	) {
		return { response: conflict('chore_occurrence_changed') };
	}
	return {
		tapAt: completedAt === undefined ? null : clampTapTime(new Date(completedAt), Date.now()),
	};
}

/**
 * Next due date and assignee. A floating chore anchors on the previous due date (clamped to now
 * when overdue), so early completions do not slide the cadence forward, and a late one re-anchors
 * a monthly cycle on its completion time; a fixed chore keeps its weekday or day of month. Only
 * active members join the rotation, and the score-aware ranker sees the same chore snapshot as
 * the UI's "Nächste:r" hint.
 */
export async function planAdvance(
	c: ChoreSnapshot,
	tapAt: Date | null,
	zone: string,
): Promise<AdvancePlan> {
	const at = tapAt ?? new Date();
	const nextDueAt = computeNextDueAt(
		c.nextDueAt,
		c.intervalDays,
		at,
		zone,
		c.recurrenceType,
		c.anchorAt,
		c.scheduleMode,
	);
	const late = c.scheduleMode === 'floating' && isLateCompletion(c.nextDueAt, at, zone);
	const effectiveAnchor = late ? at : c.anchorAt;
	const [members, absenceRows, wgChoresSnapshot] = await Promise.all([
		db
			.select({ id: wgMembers.id, name: wgMembers.name })
			.from(wgMembers)
			.where(and(eq(wgMembers.wgId, c.wgId), isNull(wgMembers.deactivatedAt)))
			.orderBy(wgMembers.createdAt),
		db
			.select({
				memberId: memberAbsences.memberId,
				startDate: memberAbsences.startDate,
				endDate: memberAbsences.endDate,
			})
			.from(memberAbsences)
			.where(
				and(
					eq(memberAbsences.wgId, c.wgId),
					gte(memberAbsences.endDate, startOfDay(nextDueAt, zone)),
				),
			),
		db
			.select({
				assignedMemberId: chores.assignedMemberId,
				nextDueAt: chores.nextDueAt,
				effort: chores.effort,
				intervalDays: chores.intervalDays,
				recurrenceType: chores.recurrenceType,
			})
			.from(chores)
			.where(eq(chores.wgId, c.wgId)),
	]);
	const absentMemberIds = getAbsentMemberIds(
		absenceRows.map((absence) => ({
			memberId: absence.memberId,
			startDate: absence.startDate.toISOString(),
			endDate: absence.endDate.toISOString(),
		})),
		// The next assignee has to be available on the next due day, not today: someone back
		// tomorrow can take a chore due next week.
		zone,
		nextDueAt.getTime(),
	);
	const openGapsByMember = computeOpenGapsByMember(
		wgChoresSnapshot.map((row) => ({
			assignedMemberId: row.assignedMemberId,
			nextDueAt: row.nextDueAt.toISOString(),
		})),
		zone,
		at.getTime(),
	);
	const nextAssigned = chooseNextAvailableMember({
		timeZone: zone,
		members,
		currentMemberId: c.assignedMemberId,
		absentMemberIds,
		chores: wgChoresSnapshot.map((row) => ({
			assignedMemberId: row.assignedMemberId,
			openGapCountForAssignee: row.assignedMemberId
				? (openGapsByMember.get(row.assignedMemberId) ?? 0)
				: 0,
			nextDueAt: row.nextDueAt.toISOString(),
			effort: row.effort,
			intervalDays: row.intervalDays,
			recurrenceType: row.recurrenceType,
		})),
	});
	return { at, nextDueAt, nextAssigned, effectiveAnchor };
}

/**
 * Moves the chore to its planned next occurrence and closes its swap request, in the caller's
 * transaction. The update is a compare-and-set on the snapshot used for cadence and rotation;
 * losing it to a concurrent completion or edit is a normal outcome that commits nothing, so the
 * caller must write nothing else then (`updated` is undefined).
 */
export async function advanceChore(
	tx: DbTransaction,
	c: ChoreSnapshot,
	plan: AdvancePlan,
	actorMemberId: string,
) {
	// The planned assignee may have moved out since planning; the lock keeps them from leaving
	// before this commits, and the chore stays unassigned otherwise.
	const nextAssigned =
		plan.nextAssigned && (await lockActiveMember(tx, c.wgId, plan.nextAssigned))
			? plan.nextAssigned
			: null;
	const assigneeMatch = c.assignedMemberId
		? eq(chores.assignedMemberId, c.assignedMemberId)
		: isNull(chores.assignedMemberId);
	// A new assignee must not be muted by the previous assignee's 18 h reminder throttle; an
	// unchanged assignee keeps it so a single-member WG is not reminded twice a day.
	const reminderReset = nextAssigned !== c.assignedMemberId ? { lastReminderAt: null } : {};
	const [updated] = await tx
		.update(chores)
		.set({
			nextDueAt: plan.nextDueAt,
			assignedMemberId: nextAssigned,
			anchorAt: plan.effectiveAnchor,
			// Bumps the version `expectedUpdatedAt` edits compare against, never backwards.
			updatedAt: sql`greatest(clock_timestamp(), ${chores.updatedAt} + interval '1 millisecond')`,
			...reminderReset,
		})
		.where(
			and(
				eq(chores.id, c.id),
				assigneeMatch,
				eq(chores.nextDueAt, c.nextDueAt),
				eq(chores.intervalDays, c.intervalDays),
				eq(chores.recurrenceType, c.recurrenceType),
				eq(chores.scheduleMode, c.scheduleMode),
			),
		)
		.returning();
	if (!updated) return { updated: undefined, nextAssigned };
	await tx
		.update(announcements)
		.set({
			status: 'resolved',
			resolvedAt: plan.at,
			resolvedByMemberId: actorMemberId,
			updatedAt: plan.at,
		})
		.where(
			and(
				eq(announcements.wgId, c.wgId),
				eq(announcements.status, 'open'),
				eq(announcements.source, 'chore_swap'),
				choreSwapSourcePath(c.id),
			),
		);
	return { updated, nextAssigned };
}
