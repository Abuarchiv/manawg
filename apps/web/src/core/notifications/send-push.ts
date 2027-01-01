import 'server-only';
import { eq, inArray, sql } from 'drizzle-orm';
import { db, type PushSubscription, pushSubscriptions, wgMembers } from '@/core/db';
import { nativePushTransports } from '@/core/infra/env';
import { logApiError } from '@/core/infra/observability';
import { BURST_WINDOW_MS } from '@/core/notifications/burst-tag';
import {
	type NativePushMessage,
	PUSH_REQUEST_TIMEOUT_MS,
	PUSH_TTL_SECONDS,
	type PushPriority,
	pushAgent,
	sendApns,
	sendFcm,
} from '@/core/notifications/native-push';
import type { NotificationEvent } from '@/core/notifications/notifications';
import {
	isInvalidSubscriptionKeyError,
	isServerKeyRejection,
	isTransientWebPushError,
	parseWebPushStatusCode,
} from '@/core/notifications/web-push-errors';

interface PushResult {
	sent: number;
	failures: unknown[];
}
type Delivery = 'sent' | 'gone' | 'skipped';

const PUSH_RETRY_DELAYS_MS = [100, 300] as const;
/**
 * Pauses before a 404/410 ("subscription gone") is believed. FCM answers 410 for a subscription it
 * issued only seconds ago until it has propagated (measured up to about 6 s), and now and then once
 * for an older one; removing the subscription then would silently end push for that device.
 */
const PUSH_GONE_CONFIRM_DELAYS_MS = [1_500] as const;
const NEW_SUBSCRIPTION_GONE_DELAYS_MS = [1_000, 2_000, 4_000] as const;
/** A subscription this young is never removed as gone, only reported as a failed delivery. */
const NEW_SUBSCRIPTION_GRACE_MS = 2 * 60_000;

/** The native apps have no screen for these yet, so a tap would lead nowhere. */
const WEB_ONLY_EVENTS = /^inventory\./;
/** Screens older apps lack. An app names the ones it has in its user agent: "ManaWG (chat board calendar)". */
const NEWER_SCREENS: Readonly<Record<string, RegExp>> = {
	chat: /\(.*\bchat\b.*\)/,
	announcement: /\(.*\bboard\b.*\)/,
	event: /\(.*\bcalendar\b.*\)/,
};

/** The contact the push services reach for abuse; null in development and tests, where push is skipped. */
function resolveVapidSubject(): string | null {
	const subject = process.env.VAPID_SUBJECT?.trim();
	if (subject) return subject;
	if (process.env.NODE_ENV === 'production') {
		throw new Error('VAPID_SUBJECT must be configured in production');
	}
	return null;
}

async function configureWebPush(): Promise<typeof import('web-push') | null> {
	const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
	const privateKey = process.env.VAPID_PRIVATE_KEY;
	if (!publicKey || !privateKey) return null;
	const subject = resolveVapidSubject();
	if (!subject) return null;
	const webPush = await import('web-push');
	webPush.setVapidDetails(subject, publicKey, privateKey);
	return webPush;
}

/** Whether this server can deliver over any of the three ways. */
export function isPushConfigured(): boolean {
	const native = nativePushTransports(process.env);
	return (
		native.apns ||
		native.fcm ||
		Boolean(
			process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY &&
				process.env.VAPID_PRIVATE_KEY &&
				process.env.VAPID_SUBJECT?.trim(),
		)
	);
}

async function withRetries<T>(
	send: () => Promise<T>,
	delaysFor: (err: unknown) => readonly number[],
): Promise<T> {
	for (let attempt = 0; ; attempt += 1) {
		try {
			return await send();
		} catch (err) {
			const delays = delaysFor(err);
			if (attempt >= delays.length) throw err;
			await new Promise((resolve) => setTimeout(resolve, delays[attempt]));
		}
	}
}

const transientDelays = (err: unknown): readonly number[] =>
	isTransientWebPushError(err) ? PUSH_RETRY_DELAYS_MS : [];
/** APNs closes its long-lived connection at will; a request caught by that never reached a phone. */
const nativeDelays = (err: unknown): readonly number[] =>
	String((err as { code?: unknown } | null)?.code).startsWith('ERR_HTTP2_')
		? PUSH_RETRY_DELAYS_MS
		: transientDelays(err);
const isGoneStatus = (err: unknown): boolean => [404, 410].includes(parseWebPushStatusCode(err));

async function sendToBrowser(
	webPush: typeof import('web-push'),
	sub: PushSubscription,
	message: NativePushMessage,
	priority: PushPriority,
	isNew: boolean,
): Promise<Delivery> {
	try {
		await withRetries(
			() =>
				webPush.sendNotification(
					{ endpoint: sub.endpoint, keys: { p256dh: sub.p256dh ?? '', auth: sub.authKey ?? '' } },
					JSON.stringify({ ...message, icon: '/icon-192.png?v=6' }),
					{
						TTL: PUSH_TTL_SECONDS[priority],
						urgency: priority === 'urgent' ? 'high' : 'normal',
						timeout: PUSH_REQUEST_TIMEOUT_MS,
						agent: pushAgent,
					},
				),
			(err) => {
				if (!isGoneStatus(err)) return transientDelays(err);
				return isNew ? NEW_SUBSCRIPTION_GONE_DELAYS_MS : PUSH_GONE_CONFIRM_DELAYS_MS;
			},
		);
		return 'sent';
	} catch (err) {
		if ((isGoneStatus(err) && !isNew) || isInvalidSubscriptionKeyError(err)) return 'gone';
		throw err;
	}
}

/**
 * Bursts already shown per device. The service worker of the web app silences the replacement
 * itself; a phone shows what it gets, so the server has to know. Kept in memory: after a restart, or
 * with several processes, one entry of a burst makes a sound again.
 */
const shownBursts = new Map<string, number>();

function rememberBurst(key: string, now: number): void {
	for (const [known, expiresAt] of shownBursts) if (expiresAt <= now) shownBursts.delete(known);
	shownBursts.set(key, now + BURST_WINDOW_MS);
}

async function sendToApp(
	transport: 'apns' | 'fcm',
	sub: PushSubscription,
	message: NativePushMessage,
	priority: PushPriority,
	isNew: boolean,
): Promise<Delivery> {
	const send = transport === 'apns' ? sendApns : sendFcm;
	const burst = message.tag?.startsWith('shopping:') ? `${sub.id}:${message.tag}` : null;
	const silent = burst !== null && shownBursts.has(burst);
	const delivery = await withRetries(
		() => send(sub.endpoint, silent ? { ...message, silent } : message, priority),
		nativeDelays,
	);
	if (delivery === 'gone' && isNew) throw new Error('new device reported as unregistered');
	if (delivery === 'sent' && burst) rememberBurst(burst, Date.now());
	return delivery;
}

/** Sends one message to every device of a member and forgets the devices that are gone. */
export async function sendPush(
	memberId: string,
	event: NotificationEvent,
	message: { title: string; body: string; url: string; tag?: string },
	priority: PushPriority,
): Promise<PushResult> {
	const subs = await db
		.select()
		.from(pushSubscriptions)
		.where(eq(pushSubscriptions.memberId, memberId));
	const failures: unknown[] = [];
	const native = nativePushTransports(process.env);
	const isNative = (sub: PushSubscription) => sub.transport === 'apns' || sub.transport === 'fcm';
	let webPush: Awaited<ReturnType<typeof configureWebPush>> = null;
	if (!subs.every(isNative)) {
		try {
			webPush = await configureWebPush();
		} catch (err) {
			// A broken web setup must not keep the message from the phones.
			failures.push(err);
		}
	}

	async function deliver(sub: PushSubscription): Promise<Delivery> {
		const isNew = Date.now() - sub.createdAt.getTime() < NEW_SUBSCRIPTION_GRACE_MS;
		if (sub.transport === 'apns' || sub.transport === 'fcm') {
			if (!native[sub.transport] || WEB_ONLY_EVENTS.test(event)) return 'skipped';
			const screen = NEWER_SCREENS[event.split('.', 1)[0] ?? ''];
			if (screen && !screen.test(sub.userAgent ?? '')) return 'skipped';
			return sendToApp(sub.transport, sub, message, priority, isNew);
		}
		return webPush ? sendToBrowser(webPush, sub, message, priority, isNew) : 'skipped';
	}

	let sent = 0;
	// Stale subscriptions are collected first and deleted in ONE statement
	// after the fan-out below. Deleting inside the concurrent callbacks made
	// the follow-up pushOptIn check race against deletions that had not
	// committed yet.
	const staleSubscriptionIds: string[] = [];
	const refused: { sub: PushSubscription; err: unknown }[] = [];
	const reachedServices = new Set<string>();
	await Promise.allSettled(
		subs.map(async (sub) => {
			try {
				const delivery = await deliver(sub);
				if (delivery === 'sent') {
					sent += 1;
					if (!isNative(sub)) reachedServices.add(new URL(sub.endpoint).origin);
				}
				if (delivery === 'gone') staleSubscriptionIds.push(sub.id);
			} catch (err) {
				refused.push({ sub, err });
			}
		}),
	);
	for (const { sub, err } of refused) {
		// The same service took the current key for another device, so this subscription belongs to
		// a replaced one. Without that proof the server's own key may be wrong, and nothing is removed.
		if (
			!isNative(sub) &&
			isServerKeyRejection(err) &&
			reachedServices.has(new URL(sub.endpoint).origin)
		) {
			staleSubscriptionIds.push(sub.id);
			continue;
		}
		failures.push(err);
		const way = isNative(sub) ? sub.transport : 'web';
		logApiError(
			`[notifications] ${way} push failed status:${parseWebPushStatusCode(err) || 'none'}`,
			err,
		);
	}
	if (staleSubscriptionIds.length > 0) await forgetDevices(memberId, staleSubscriptionIds);
	return { sent, failures };
}

async function forgetDevices(memberId: string, subscriptionIds: string[]): Promise<void> {
	// Single batched delete, strictly after every push attempt settled.
	await db.delete(pushSubscriptions).where(inArray(pushSubscriptions.id, subscriptionIds));
	const remainingSubscriptions = await db
		.select({ id: pushSubscriptions.id })
		.from(pushSubscriptions)
		.where(eq(pushSubscriptions.memberId, memberId));
	if (remainingSubscriptions.length > 0) return;
	await db
		.update(wgMembers)
		.set({
			pushOptIn: sql<boolean>`exists (
				select 1
				from ${pushSubscriptions}
				where ${pushSubscriptions.memberId} = ${memberId}
			)`,
		})
		.where(eq(wgMembers.id, memberId));
}
