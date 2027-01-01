import { and, eq, inArray, isNull } from 'drizzle-orm';
import { db, wgMembers, wgs } from '@/core/db';
import { captureException } from '@/core/infra/observability';
import { chatLevelAllows, isQuietHoursActive } from '@/core/notifications/notification-preferences';
import {
	formatNotificationMessage,
	type NotificationEvent,
	type NotificationMessage,
	notificationCategoryForEvent,
	notificationPriorityForEvent,
} from '@/core/notifications/notifications';
import { isPushConfigured, sendPush } from '@/core/notifications/send-push';
import { wallMinutes } from '@/core/utils/flat-day';
import { DEFAULT_TIME_ZONE } from '@/core/validators/time-zone';
import { isLocale, type Locale } from '@/shared/i18n/locale';

export interface DispatchInput {
	wg: { id: string; name: string; shareCode: string };
	event: NotificationEvent;
	payload: Record<string, unknown>;
	targetMemberIds?: string[];
	excludeMemberId?: string;
	/** More members to skip, e.g. those already notified directly about the same event. */
	excludeMemberIds?: readonly string[];
	bypassPreferences?: boolean;
	/** Delivers through quiet hours, e.g. a change to an event that starts within a day. */
	urgent?: boolean;
	/**
	 * Same-tag notifications replace each other on the device. The service worker keeps a
	 * replacement silent for `shopping:` and `chat:` tags (see `burstTag`); any other tag buzzes again.
	 */
	tag?: string;
}

export type NotificationDispatchWarning =
	| null
	| 'notification_delivery_failed'
	| 'notification_delivery_unknown';

export interface DispatchNotificationSafelyOptions {
	timeoutMs?: number;
	dispatch?: typeof dispatchNotification;
}

// Fan-out is chunked instead of firing every member's push at once: large
// WGs would otherwise open one burst of connections and risk provider rate
// limits. WG membership is capped, so batches stay small either way.
const PUSH_BATCH_SIZE = 10;
const PUSH_BATCH_DELAY_MS = 250;

async function mapInBatches<T, R>(
	items: readonly T[],
	batchSize: number,
	fn: (item: T) => Promise<R>,
): Promise<PromiseSettledResult<R>[]> {
	const results: PromiseSettledResult<R>[] = [];
	for (let start = 0; start < items.length; start += batchSize) {
		const batch = items.slice(start, start + batchSize);
		results.push(...(await Promise.allSettled(batch.map(fn))));
		if (start + batchSize < items.length) {
			await new Promise((resolve) => setTimeout(resolve, PUSH_BATCH_DELAY_MS));
		}
	}
	return results;
}

/**
 * Same-origin path for the notification click. The service worker resolves it
 * against its own origin; an absolute URL built from the configured app URL
 * opened only `/` whenever that URL differed from the origin the app runs on.
 */
function buildNotificationUrl(shareCode: string, urlPath: string): string {
	const normalizedPath = urlPath.startsWith('/') ? urlPath : `/${urlPath}`;
	// The WG start page has no trailing slash.
	return `/wg/${encodeURIComponent(shareCode)}${normalizedPath === '/' ? '' : normalizedPath}`;
}

export class NoPushSubscriptionError extends Error {
	constructor() {
		super('no_push_subscription');
		this.name = 'NoPushSubscriptionError';
	}
}

export async function dispatchNotification(
	input: DispatchInput,
): Promise<{ sent: number; failures: unknown[] }> {
	if (input.targetMemberIds?.length === 0) return { sent: 0, failures: [] };

	const rows = await db
		.select({
			id: wgMembers.id,
			pushOptIn: wgMembers.pushOptIn,
			notifyAnnouncements: wgMembers.notifyAnnouncements,
			notifyChores: wgMembers.notifyChores,
			notifyExpenses: wgMembers.notifyExpenses,
			notifyShopping: wgMembers.notifyShopping,
			notifyInventory: wgMembers.notifyInventory,
			notifyReminders: wgMembers.notifyReminders,
			notifyChat: wgMembers.notifyChat,
			notifyChatMentionsOnly: wgMembers.notifyChatMentionsOnly,
			notifyEvents: wgMembers.notifyEvents,
			quietStartHour: wgMembers.quietStartHour,
			quietEndHour: wgMembers.quietEndHour,
			locale: wgMembers.locale,
			timeZone: wgs.timeZone,
		})
		.from(wgMembers)
		.innerJoin(wgs, eq(wgMembers.wgId, wgs.id))
		// Moved-out members never receive push, even when explicitly targeted.
		.where(
			input.targetMemberIds?.length
				? and(
						eq(wgMembers.wgId, input.wg.id),
						inArray(wgMembers.id, input.targetMemberIds),
						isNull(wgMembers.deactivatedAt),
					)
				: and(eq(wgMembers.wgId, input.wg.id), isNull(wgMembers.deactivatedAt)),
		);

	const timeZone = rows[0]?.timeZone ?? DEFAULT_TIME_ZONE;
	// One message per distinct recipient locale (one per language), formatted on first use.
	const messages = new Map<Locale, NotificationMessage>();
	const messageFor = (locale: Locale): NotificationMessage => {
		let message = messages.get(locale);
		if (!message) {
			message = formatNotificationMessage(
				input.event,
				{ ...input.payload, wgName: input.wg.name },
				locale,
				timeZone,
			);
			messages.set(locale, message);
		}
		return message;
	};
	const category = notificationCategoryForEvent(input.event);
	const priority = input.urgent ? 'urgent' : notificationPriorityForEvent(input.event);
	// Quiet hours follow the clock of the flat, never the host process timezone.
	const currentHour = Math.floor(wallMinutes(new Date(), timeZone) / 60);

	const targetMembers = rows
		.filter((member) => member.id !== input.excludeMemberId)
		.filter((member) => !input.excludeMemberIds?.includes(member.id))
		.filter(
			(member) =>
				input.bypassPreferences ||
				priority === 'urgent' ||
				!isQuietHoursActive(currentHour, member.quietStartHour, member.quietEndHour),
		)
		.filter((member) => {
			if (input.bypassPreferences) return true;
			if (category === 'announcements') return member.notifyAnnouncements;
			if (category === 'chores') return member.notifyChores;
			if (category === 'expenses') return member.notifyExpenses;
			if (category === 'inventory') return member.notifyInventory;
			if (category === 'events') return member.notifyEvents;
			if (category === 'reminders') return member.notifyReminders;
			if (category === 'chat') return chatLevelAllows(member, input.event);
			return member.notifyShopping;
		});

	const pushResults = await mapInBatches(targetMembers, PUSH_BATCH_SIZE, async (member) => {
		if (!member.pushOptIn) return { sent: 0, failures: [] };
		const message = messageFor(isLocale(member.locale) ? member.locale : 'de');
		const url = buildNotificationUrl(input.wg.shareCode, message.urlPath);
		return sendPush(
			member.id,
			input.event,
			{ title: message.title, body: message.body, url, ...(input.tag ? { tag: input.tag } : {}) },
			priority,
		);
	});

	const sentTotal = pushResults
		.filter(
			(result): result is PromiseFulfilledResult<{ sent: number; failures: unknown[] }> =>
				result.status === 'fulfilled',
		)
		.reduce((total, result) => total + result.value.sent, 0);
	const failures = pushResults.flatMap((result) =>
		result.status === 'fulfilled' ? result.value.failures : [result.reason],
	);
	if (input.event === 'notification.test' && sentTotal === 0) {
		if (failures[0]) throw failures[0];
		// Push is configured, but the member has no live subscription left
		// (opted out, or the push service answered 404/410 and it was removed).
		if (isPushConfigured()) throw new NoPushSubscriptionError();
		throw new Error('notification_delivery_failed');
	}
	return { sent: sentTotal, failures };
}

const DEFAULT_NOTIFICATION_DISPATCH_TIMEOUT_MS = 5_000;

export async function dispatchNotificationSafely(
	input: DispatchInput,
	options: DispatchNotificationSafelyOptions = {},
): Promise<{ sent: number; warning: NotificationDispatchWarning }> {
	let timeoutId: ReturnType<typeof setTimeout> | undefined;
	try {
		const timeout = new Promise<never>((_, reject) => {
			timeoutId = setTimeout(
				() => reject(new Error('notification delivery timed out')),
				options.timeoutMs ?? DEFAULT_NOTIFICATION_DISPATCH_TIMEOUT_MS,
			);
		});
		const result = await Promise.race([(options.dispatch ?? dispatchNotification)(input), timeout]);
		return {
			sent: result.sent,
			warning: result.failures.length > 0 ? 'notification_delivery_failed' : null,
		};
	} catch (err) {
		captureException(err, { action: 'dispatchNotificationSafely', event: input.event });
		return { sent: 0, warning: 'notification_delivery_unknown' };
	} finally {
		if (timeoutId !== undefined) clearTimeout(timeoutId);
	}
}
