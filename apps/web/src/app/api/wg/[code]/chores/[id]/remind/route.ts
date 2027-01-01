import { and, eq } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { chores, db, idempotencyResponses, memberAbsences, wgMembers } from '@/core/db';
import { type Prepared, responseCodec, withIdempotentWrite } from '@/core/db/idempotent-write';
import { UUID_PATTERN } from '@/core/guards/api-auth';
import { requireWgMember } from '@/core/guards/require-wg-member';
import { withWgRoute } from '@/core/guards/with-wg-route';
import {
	badRequest,
	conflict,
	forbidden,
	notFound,
	rateLimitResponse,
	tooMany,
} from '@/core/http/api-errors';
import { dispatchNotificationSafely } from '@/core/notifications/notification-dispatch';
import { isQuietHoursActive } from '@/core/notifications/notification-preferences';
import { checkRateLimit, reminderSendLimiter } from '@/core/rate-limit';
import { dayKeyOf, wallMinutes } from '@/core/utils/flat-day';
import { getAbsentMemberIds } from '@/features/chores/absence';
import { getChoreStatus } from '@/features/chores/chore-status';

interface ReminderTarget {
	assigneeId: string;
	title: string;
	nextDueAt: string;
}

/**
 * One push to whoever an overdue chore lies with, at most once per chore and day for the whole
 * flat: the day is the idempotency key, so the second request replays and is turned away.
 */
export const POST = withWgRoute<{ id: string }>('chores remind', async (req, { code, id }) => {
	if (!UUID_PATTERN.test(id)) return badRequest('id_invalid');
	const auth = await requireWgMember(req, code);
	if (!auth.ok) return auth.response;
	const { wg, member } = auth;

	// Everything that can turn a reminder down runs before the day is claimed.
	const prepare = async (): Promise<Prepared<ReminderTarget, NextResponse>> => {
		const [chore] = await db
			.select({
				title: chores.title,
				nextDueAt: chores.nextDueAt,
				assignedMemberId: chores.assignedMemberId,
			})
			.from(chores)
			.where(and(eq(chores.id, id), eq(chores.wgId, wg.id)))
			.limit(1);
		if (!chore) return { stop: notFound('chore_not_found') };
		const assigneeId = chore.assignedMemberId;
		if (assigneeId === member.memberId) return { stop: badRequest('own_chore') };
		const nextDueAt = chore.nextDueAt.toISOString();
		if (getChoreStatus(nextDueAt, wg.timeZone).state !== 'overdue') {
			return { stop: conflict('chore_not_overdue', 'chore_not_overdue') };
		}
		const unavailable = () => ({
			stop: conflict('assignee_unavailable', 'assignee_unavailable'),
		});
		if (!assigneeId) return unavailable();
		const [assignee] = await db
			.select({
				deactivatedAt: wgMembers.deactivatedAt,
				notifyChores: wgMembers.notifyChores,
				pushOptIn: wgMembers.pushOptIn,
				quietStartHour: wgMembers.quietStartHour,
				quietEndHour: wgMembers.quietEndHour,
			})
			.from(wgMembers)
			.where(and(eq(wgMembers.id, assigneeId), eq(wgMembers.wgId, wg.id)))
			.limit(1);
		if (!assignee || assignee.deactivatedAt) return unavailable();
		const absences = await db
			.select({
				memberId: memberAbsences.memberId,
				startDate: memberAbsences.startDate,
				endDate: memberAbsences.endDate,
			})
			.from(memberAbsences)
			.where(and(eq(memberAbsences.wgId, wg.id), eq(memberAbsences.memberId, assigneeId)));
		const away = getAbsentMemberIds(
			absences.map((absence) => ({
				memberId: absence.memberId,
				startDate: absence.startDate.toISOString(),
				endDate: absence.endDate.toISOString(),
			})),
			wg.timeZone,
		);
		if (away.length > 0) return unavailable();
		if (!assignee.notifyChores) {
			return { stop: forbidden('assignee_opted_out', 'assignee_opted_out') };
		}
		if (!assignee.pushOptIn) {
			return { stop: conflict('assignee_no_push', 'assignee_no_push') };
		}
		const hour = Math.floor(wallMinutes(new Date(), wg.timeZone) / 60);
		if (isQuietHoursActive(hour, assignee.quietStartHour, assignee.quietEndHour)) {
			return { stop: conflict('assignee_quiet_hours', 'assignee_quiet_hours') };
		}
		const limited = rateLimitResponse(
			await checkRateLimit(reminderSendLimiter, `reminder:${member.memberId}`),
			'reminder_rate_limited',
			'reminder_rate_limited',
		);
		if (limited) return { stop: limited };
		return { input: { assigneeId, title: chore.title, nextDueAt } };
	};

	const scope = `chore-reminder:${wg.id}:${id}`;
	const key = dayKeyOf(new Date(), wg.timeZone);
	const result = await withIdempotentWrite(
		{
			scope,
			key,
			codec: responseCodec(),
			prepare,
		},
		async (_tx, target) => ({ status: 200, body: null, context: target }),
	);
	if (result.kind === 'stopped') return result.response;
	if (result.kind === 'replayed' || !result.context) {
		return tooMany('chore_reminder_cooldown', 'chore_reminder_cooldown');
	}
	const { assigneeId, title, nextDueAt } = result.context;
	const { sent, warning } = await dispatchNotificationSafely({
		wg,
		event: 'chore.reminder',
		payload: { actorName: member.name, choreId: id, title, nextDueAt },
		targetMemberIds: [assigneeId],
	});
	// Nobody got it for certain: the day stays free for another try. After a timeout it may have arrived.
	if (sent === 0 && warning !== 'notification_delivery_unknown') {
		await db
			.delete(idempotencyResponses)
			.where(and(eq(idempotencyResponses.scope, scope), eq(idempotencyResponses.key, key)));
	}
	return NextResponse.json({ delivered: sent > 0, warning });
});
