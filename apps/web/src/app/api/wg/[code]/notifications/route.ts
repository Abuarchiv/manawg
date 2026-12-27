import { and, eq } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { recordAuditEvent } from '@/core/audit';
import { db, pushSubscriptions, wgMembers } from '@/core/db';
import { lockActiveAccountMember } from '@/core/db/account-deletion';
import {
	type IdempotentWriteResult,
	rejectWrite,
	responseCodec,
	type WriteOutcome,
	type Rejected as WriteRejection,
	withIdempotentWrite,
} from '@/core/db/idempotent-write';
import { TransactionAbort, withTransaction } from '@/core/db/transaction';
import { requireLiveSession } from '@/core/guards/require-live-session';
import { requireWgMember } from '@/core/guards/require-wg-member';
import { withWgRoute } from '@/core/guards/with-wg-route';
import {
	conflict,
	forbidden,
	notFound,
	rateLimitResponse,
	serverError,
	unauthorized,
} from '@/core/http/api-errors';
import { parseBody } from '@/core/http/parse-body';
import { readIdempotencyKey } from '@/core/idempotency-store';
import { checkEnv, nativePushTransports, runtimeEnv } from '@/core/infra/env';
import { logApiError } from '@/core/infra/observability';
import {
	dispatchNotification,
	NoPushSubscriptionError,
} from '@/core/notifications/notification-dispatch';
import {
	CHAT_NOTIFY_LEVELS,
	chatLevelFromColumns,
	chatLevelToColumns,
} from '@/core/notifications/notification-preferences';
import { checkRateLimit, notifTestLimiter, wgWriteLimiter } from '@/core/rate-limit';
import { pushSubscribeSchema, storedPushEndpointSchema } from '@/core/validators/push-endpoint';
import { PUSH_ENDPOINT_HEADER } from '@/shared/lib/member-header';
import {
	type NotificationSettingsUpdate,
	type NotificationWriter,
	subscribePush,
	unsubscribePush,
	updateNotificationSettings,
} from './notification-writes';

const NOTIFICATION_BODY_BYTES = 16 * 1024;
const notificationCodec = responseCodec();

type Rejected = WriteRejection<NextResponse>;

const patchSchema = z.object({
	pushOptIn: z.boolean().optional(),
	notifyAnnouncements: z.boolean().optional(),
	notifyChores: z.boolean().optional(),
	notifyExpenses: z.boolean().optional(),
	notifyShopping: z.boolean().optional(),
	notifyInventory: z.boolean().optional(),
	notifyReminders: z.boolean().optional(),
	notifyChat: z.boolean().optional(),
	notifyChatLevel: z.enum(CHAT_NOTIFY_LEVELS).optional(),
	notifyEvents: z.boolean().optional(),
	notifyStatementEmail: z.boolean().optional(),
	choreReminderLeadDays: z.union([z.literal(0), z.literal(1)]).optional(),
	quietStartHour: z.number().int().min(0).max(23).nullable().optional(),
	quietEndHour: z.number().int().min(0).max(23).nullable().optional(),
});

const postSchema = z.discriminatedUnion('action', [
	z.object({ action: z.literal('test_notification') }),
	pushSubscribeSchema,
	z.object({
		action: z.literal('push_unsubscribe'),
		endpoint: storedPushEndpointSchema,
	}),
]);

export const GET = withWgRoute('notifications GET', async (req, { code }) => {
	const auth = await requireWgMember(req, code);
	if (!auth.ok) return auth.response;
	const wg = auth.wg;

	const member = await db.query.wgMembers.findFirst({
		where: and(eq(wgMembers.id, auth.member.memberId), eq(wgMembers.wgId, wg.id)),
		columns: {
			pushOptIn: true,
			notifyAnnouncements: true,
			notifyChores: true,
			notifyExpenses: true,
			notifyShopping: true,
			notifyInventory: true,
			notifyReminders: true,
			notifyChat: true,
			notifyChatMentionsOnly: true,
			notifyEvents: true,
			notifyStatementEmail: true,
			choreReminderLeadDays: true,
			quietStartHour: true,
			quietEndHour: true,
		},
	});
	if (!member) return notFound('member_not_found');
	const endpoint = req.headers.get(PUSH_ENDPOINT_HEADER);
	const device =
		endpoint &&
		(await db.query.pushSubscriptions.findFirst({
			where: and(
				eq(pushSubscriptions.memberId, auth.member.memberId),
				eq(pushSubscriptions.endpoint, endpoint),
			),
			columns: { id: true },
		}));

	return NextResponse.json({
		pushOptIn: member.pushOptIn,
		...(endpoint ? { deviceRegistered: Boolean(device) } : {}),
		notifyAnnouncements: member.notifyAnnouncements,
		notifyChores: member.notifyChores,
		notifyExpenses: member.notifyExpenses,
		notifyShopping: member.notifyShopping,
		notifyInventory: member.notifyInventory,
		notifyReminders: member.notifyReminders,
		notifyChat: member.notifyChat,
		notifyChatLevel: chatLevelFromColumns(member),
		notifyEvents: member.notifyEvents,
		notifyStatementEmail: member.notifyStatementEmail,
		choreReminderLeadDays: member.choreReminderLeadDays,
		quietStartHour: member.quietStartHour,
		quietEndHour: member.quietEndHour,
		pushConfigured: !checkEnv(runtimeEnv()).degraded.some(
			(entry) => entry.feature === 'push-notifications',
		),
		// `pushConfigured` stays about browsers, whose switch depends on it.
		nativePush: nativePushTransports(process.env),
	});
});

function memberGate(writer: NotificationWriter): () => Promise<NextResponse | null> {
	return async () => {
		const member = await withTransaction((tx) =>
			lockActiveAccountMember(tx, writer.wgId, writer.memberId, writer.authUserId),
		);
		return member ? null : unauthorized('member_deactivated', 'member_deactivated');
	};
}

function settingsUpdate(data: z.infer<typeof patchSchema>): NotificationSettingsUpdate {
	const update: NotificationSettingsUpdate = {};
	for (const field of [
		'pushOptIn',
		'notifyAnnouncements',
		'notifyChores',
		'notifyExpenses',
		'notifyShopping',
		'notifyInventory',
		'notifyReminders',
		'notifyChat',
		'notifyEvents',
		'notifyStatementEmail',
	] as const) {
		const value = data[field];
		if (typeof value === 'boolean') update[field] = value;
	}
	// The level wins over the legacy on/off switch when a client sends both. A bare boolean keeps its
	// old meaning (true = all messages, false = off), so a stored "mentions" level does not survive it.
	if (data.notifyChatLevel) Object.assign(update, chatLevelToColumns(data.notifyChatLevel));
	else if (typeof data.notifyChat === 'boolean') {
		Object.assign(update, chatLevelToColumns(data.notifyChat ? 'all' : 'off'));
	}
	if (data.choreReminderLeadDays !== undefined) {
		update.choreReminderLeadDays = data.choreReminderLeadDays;
	}
	if (data.quietStartHour !== undefined) update.quietStartHour = data.quietStartHour;
	if (data.quietEndHour !== undefined) update.quietEndHour = data.quietEndHour;
	return update;
}

export const PATCH = withWgRoute('notifications PATCH', async (req, { code }) => {
	const parsed = await parseBody(req, patchSchema, {
		maxBytes: NOTIFICATION_BODY_BYTES,
		fieldErrors: { quietStartHour: 'quiet_hours_invalid', quietEndHour: 'quiet_hours_invalid' },
	});
	if (!parsed.ok) return parsed.response;
	const auth = await requireWgMember(req, code);
	if (!auth.ok) return auth.response;
	const wg = auth.wg;
	const limited = rateLimitResponse(
		await checkRateLimit(wgWriteLimiter, `notif-patch:${wg.id}:${auth.member.memberId}`),
	);
	if (limited) return limited;
	const writer = { wgId: wg.id, memberId: auth.member.memberId, authUserId: auth.authUserId };
	const update = settingsUpdate(parsed.data);

	const result = await withIdempotentWrite(
		{
			scope: `notification-patch:${wg.id}:${auth.member.memberId}`,
			key: readIdempotencyKey(req),
			codec: notificationCodec,
			beforeReplay: memberGate(writer),
		},
		async (
			tx,
		): Promise<WriteOutcome<unknown, Rejected | { memberName: string; changed: string[] }>> => {
			if (Object.keys(update).length === 0) return { status: 200, body: { ok: true } };
			const member = await updateNotificationSettings(tx, writer, update);
			if (!member) return rejectWrite(unauthorized('member_deactivated', 'member_deactivated'));
			// An unchanged save is not worth an audit row.
			if (member.changed.length === 0) return { status: 200, body: { ok: true } };
			return {
				status: 200,
				body: { ok: true },
				context: { memberName: member.name, changed: member.changed },
			};
		},
	);
	if (result.kind === 'stopped') return result.response;
	if (result.kind === 'written' && result.context) {
		if ('rejected' in result.context) return result.context.rejected;
		await recordAuditEvent({
			wgId: wg.id,
			memberId: auth.member.memberId,
			eventType: 'notification.settings.updated',
			entityType: 'member',
			entityId: auth.member.memberId,
			actorName: result.context.memberName,
			metadata: {
				notificationFields: result.context.changed,
				pushOptIn: result.context.changed.includes('pushOptIn') ? update.pushOptIn : undefined,
				quietStartHour: update.quietStartHour,
				quietEndHour: update.quietEndHour,
			},
		});
	}
	return NextResponse.json(result.body, { status: result.status });
});

type PushAuditContext = { audit: 'subscribed' | 'unsubscribed'; name: string; pushOptIn: boolean };

export const POST = withWgRoute('notifications POST', async (req, { code }) => {
	const parsed = await parseBody(req, postSchema, {
		maxBytes: NOTIFICATION_BODY_BYTES,
		fieldErrors: {
			endpoint: 'push_subscription_invalid',
			p256dh: 'push_subscription_invalid',
			authKey: 'push_subscription_invalid',
		},
	});
	if (!parsed.ok) return parsed.response;
	const auth = await requireWgMember(req, code);
	if (!auth.ok) return auth.response;
	const wg = auth.wg;
	const writer = { wgId: wg.id, memberId: auth.member.memberId, authUserId: auth.authUserId };
	const action = parsed.data;
	const requestEndpoint = 'endpoint' in action ? action.endpoint : '';
	const actionScope =
		action.action === 'test_notification' ? 'test' : `${action.action}:${requestEndpoint}`;

	if (action.action === 'push_subscribe') {
		const subscribeLimit = rateLimitResponse(
			await checkRateLimit(wgWriteLimiter, `push-subscribe:${wg.id}:${auth.member.memberId}`),
		);
		if (subscribeLimit) return subscribeLimit;
		// A device signed out from elsewhere must not put its push back until its token expires.
		const signedOut = await requireLiveSession(req, 'notifications POST');
		if (signedOut) return signedOut;
	}

	type PostContext = Rejected | PushAuditContext;
	let result: IdempotentWriteResult<WriteOutcome<unknown, PostContext>, NextResponse>;
	try {
		result = await withIdempotentWrite<WriteOutcome<unknown, PostContext>, undefined, NextResponse>(
			{
				scope: `notification:${wg.id}:${auth.member.memberId}:${actionScope}`,
				key: readIdempotencyKey(req),
				codec: notificationCodec,
				beforeReplay: memberGate(writer),
				// After the claim, before its transaction: the limiter and the test push (it writes nothing)
				// hold no pool connection or claim row lock, and only the request that wins the claim
				// counts. A stored replay was answered before this runs; a refusal releases the claim.
				afterClaim: async () => {
					if (action.action === 'test_notification') {
						const limited = rateLimitResponse(
							await checkRateLimit(notifTestLimiter, `notif-test:${wg.id}:${auth.member.memberId}`),
							'test_notification_rate_limited',
							'test_notification_rate_limited',
						);
						if (limited) return limited;
						try {
							await dispatchNotification({
								wg,
								event: 'notification.test',
								payload: {},
								targetMemberIds: [auth.member.memberId],
								bypassPreferences: true,
							});
						} catch (err) {
							if (err instanceof NoPushSubscriptionError) {
								return conflict('no_push_subscription', 'no_push_subscription');
							}
							logApiError('[notifications POST] test notification failed', err);
							return serverError(err, 'unexpected_error');
						}
						return null;
					}
					if (action.action === 'push_unsubscribe') {
						return rateLimitResponse(
							await checkRateLimit(
								wgWriteLimiter,
								`push-unsubscribe:${wg.id}:${auth.member.memberId}`,
							),
						);
					}
					return null;
				},
			},
			async (tx) => {
				if (action.action === 'test_notification') {
					return { status: 200, body: { ok: true } };
				}
				if (action.action === 'push_subscribe') {
					const member = await subscribePush(tx, writer, {
						transport: action.transport ?? 'web',
						endpoint: action.endpoint,
						...('p256dh' in action ? { p256dh: action.p256dh, authKey: action.authKey } : {}),
						userAgent: req.headers.get('user-agent'),
					});
					return {
						status: 200,
						body: { ok: true },
						context: { audit: 'subscribed', name: member.name, pushOptIn: true },
					};
				}
				const removed = await unsubscribePush(tx, writer, requestEndpoint);
				if (!removed) return rejectWrite(unauthorized('member_deactivated', 'member_deactivated'));
				return {
					status: 200,
					body: { ok: true, endpointInUse: removed.endpointInUse },
					context: { audit: 'unsubscribed', name: removed.name, pushOptIn: removed.pushOptIn },
				};
			},
		);
	} catch (err) {
		if (action.action !== 'push_subscribe') throw err;
		if (err instanceof TransactionAbort && err.code === 'member_deactivated') {
			return unauthorized('member_deactivated', 'member_deactivated');
		}
		if (err instanceof TransactionAbort && err.code === 'endpoint_owned') {
			return forbidden('endpoint_owned', 'endpoint_owned');
		}
		logApiError('[notifications POST] push subscribe failed', err);
		return serverError(err, 'unexpected_error');
	}
	if (result.kind === 'stopped') return result.response;
	if (result.kind === 'written' && result.context) {
		if ('rejected' in result.context) return result.context.rejected;
		const subscribed = result.context.audit === 'subscribed';
		await recordAuditEvent({
			wgId: wg.id,
			memberId: auth.member.memberId,
			eventType: subscribed ? 'notification.push.subscribed' : 'notification.push.unsubscribed',
			entityType: 'member',
			entityId: auth.member.memberId,
			actorName: result.context.name,
			metadata: { notificationFields: ['pushOptIn'], pushOptIn: result.context.pushOptIn },
		});
	}
	return NextResponse.json(result.body, { status: result.status });
});
