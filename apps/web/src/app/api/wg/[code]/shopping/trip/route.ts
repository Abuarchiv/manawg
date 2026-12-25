import { and, count, eq, gte, isNull, sql } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { auditValues } from '@/core/audit-values';
import { auditEvents, db, shoppingItems, wgMembers } from '@/core/db';
import { withTransaction } from '@/core/db/transaction';
import { requireWgMember } from '@/core/guards/require-wg-member';
import { withWgRoute } from '@/core/guards/with-wg-route';
import { conflict, rateLimitResponse, tooMany } from '@/core/http/api-errors';
import { dispatchNotificationSafely } from '@/core/notifications/notification-dispatch';
import { checkRateLimit, wgWriteLimiter } from '@/core/rate-limit';

const COOLDOWN_MS = 2 * 60 * 60 * 1000;
const EVENT_TYPE = 'shopping.trip_announced';

/**
 * "I am going shopping": one push to the flatmates, at most once per member in two hours. The
 * audit row of the announcement is what the cooldown reads; no feed shows it.
 */
export const POST = withWgRoute('shopping trip POST', async (req, { code }) => {
	const auth = await requireWgMember(req, code);
	if (!auth.ok) return auth.response;
	const { wg, member } = auth;

	const limited = rateLimitResponse(
		await checkRateLimit(wgWriteLimiter, `shopping:trip:${wg.id}:${member.memberId}`),
	);
	if (limited) return limited;

	const [[open], [active]] = await Promise.all([
		db
			.select({ total: count() })
			.from(shoppingItems)
			.where(and(eq(shoppingItems.wgId, wg.id), isNull(shoppingItems.boughtAt))),
		db
			.select({ total: count() })
			.from(wgMembers)
			.where(and(eq(wgMembers.wgId, wg.id), isNull(wgMembers.deactivatedAt))),
	]);
	const openCount = open?.total ?? 0;
	if (openCount === 0) return conflict('nothing_open', 'nothing_open');
	if ((active?.total ?? 0) < 2) return conflict('alone_in_flat', 'alone_in_flat');

	// Check and insert under one lock, so two parallel taps cannot both push.
	const announcementId = await withTransaction(async (tx) => {
		await tx.execute(
			sql`select pg_advisory_xact_lock(hashtext(${`shopping-trip:${wg.id}:${member.memberId}`}))`,
		);
		const [recent] = await tx
			.select({ id: auditEvents.id })
			.from(auditEvents)
			.where(
				and(
					eq(auditEvents.wgId, wg.id),
					eq(auditEvents.eventType, EVENT_TYPE),
					eq(auditEvents.memberId, member.memberId),
					gte(auditEvents.createdAt, new Date(Date.now() - COOLDOWN_MS)),
				),
			)
			.limit(1);
		if (recent) return null;
		const [row] = await tx
			.insert(auditEvents)
			.values(
				auditValues({
					wgId: wg.id,
					memberId: member.memberId,
					eventType: EVENT_TYPE,
					entityType: 'shopping_item',
					actorName: member.name,
				}),
			)
			.returning({ id: auditEvents.id });
		return row?.id ?? null;
	});
	if (!announcementId) return tooMany('shopping_trip_cooldown', 'shopping_trip_cooldown');

	const { sent, warning } = await dispatchNotificationSafely({
		wg,
		event: 'shopping.trip',
		payload: { actorName: member.name, count: openCount },
		excludeMemberId: member.memberId,
	});
	// Nobody got it for certain: the next tap may try again. After a timeout some may have.
	if (sent === 0 && warning !== 'notification_delivery_unknown') {
		await db.delete(auditEvents).where(eq(auditEvents.id, announcementId));
	}
	return NextResponse.json({ sent, warning });
});
