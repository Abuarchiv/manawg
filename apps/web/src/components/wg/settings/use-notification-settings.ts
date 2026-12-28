'use client';

import { useTranslations } from 'next-intl';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useToast } from '@/components/ui/Toast';
import {
	notificationSaveErrorMessage,
	notificationTestErrorMessage,
} from '@/components/wg/settings/settings-errors';
import { wgLoadError } from '@/core/guards/load-errors';
import { createIdempotencyKey, shouldReleaseIdempotencyKey } from '@/core/http/idempotency-key';
import { apiFetch } from '@/core/infra/api-client';
import type {
	ChatNotifyLevel,
	ChoreReminderLeadDays,
} from '@/core/notifications/notification-preferences';
import { isPushHandoverDue, isPushOptedOut } from '@/core/notifications/push-priming';
import {
	currentKeySubscription,
	type PushDeviceState,
	persistExistingWebPushSubscription,
	readPushDeviceState,
	subscribeWebPush,
	unsubscribeWebPush,
} from '@/core/notifications/push-subscribe';
import {
	formatPushActivationError,
	formatPushDeactivationError,
} from '@/core/notifications/web-push-errors';
import { useMessage } from '@/shared/i18n/message';
import posthog from '@/shared/lib/analytics';
import { haptic } from '@/shared/lib/haptics';
import { PUSH_ENDPOINT_HEADER } from '@/shared/lib/member-header';
import type { Thing } from '@/shared/things';

export interface NotificationStatus {
	pushOptIn: boolean;
	deviceRegistered?: boolean;
	notifyAnnouncements: boolean;
	notifyChores: boolean;
	notifyExpenses: boolean;
	notifyReminders: boolean;
	notifyShopping: boolean;
	notifyInventory: boolean;
	notifyChatLevel: ChatNotifyLevel;
	notifyEvents: boolean;
	notifyStatementEmail: boolean;
	choreReminderLeadDays: ChoreReminderLeadDays;
	quietStartHour: number | null;
	quietEndHour: number | null;
	pushConfigured: boolean;
}

/** `name` picks the label in `settings.notifications.prefs`, `hint` the line in `prefHints`. */
export interface NotificationPreference {
	/** `chatLevel` is a three-way select, every other key a switch. */
	key:
		| 'notifyAnnouncements'
		| 'notifyChores'
		| 'notifyExpenses'
		| 'notifyReminders'
		| 'notifyShopping'
		| 'notifyInventory'
		| 'notifyEvents'
		| 'notifyStatementEmail'
		| 'chatLevel';
	name:
		| 'announcements'
		| 'chores'
		| 'expenses'
		| 'reminders'
		| 'shopping'
		| 'inventory'
		| 'chat'
		| 'events'
		| 'statementEmail';
	hint?: 'reminders' | 'inventory' | 'statementEmail';
	/** Its photo; the pinboard has none and shows a note instead. */
	thing: Thing | null;
}

export const NOTIFICATION_PREFERENCES: readonly NotificationPreference[] = [
	{ key: 'notifyChores', name: 'chores', thing: 'spray' },
	{ key: 'notifyShopping', name: 'shopping', thing: 'tote' },
	{ key: 'notifyInventory', name: 'inventory', hint: 'inventory', thing: 'fridge' },
	{ key: 'notifyExpenses', name: 'expenses', thing: 'receipt' },
	{ key: 'notifyReminders', name: 'reminders', hint: 'reminders', thing: 'coins' },
	{ key: 'notifyStatementEmail', name: 'statementEmail', hint: 'statementEmail', thing: 'piggy' },
	{ key: 'notifyEvents', name: 'events', thing: 'disco' },
	{ key: 'notifyAnnouncements', name: 'announcements', thing: null },
	{ key: 'chatLevel', name: 'chat', thing: 'coffee' },
];

interface NotificationSettingsInput {
	code: string;
	memberId: string;
}

/** Changes go out one after another, also across a quick switch to another tab and back. */
let saveQueue: Promise<void> = Promise.resolve();

/**
 * Notification settings of the member: push subscription, per-area switches and quiet hours.
 * A change shows at once and waits in line; each carries an idempotency key that survives a retry.
 */
export function useNotificationSettings({ code, memberId }: NotificationSettingsInput) {
	const t = useTranslations('settings.notifications');
	const m = useMessage();
	const toast = useToast();
	// `loadStatus` must keep its identity across renders, so it reads the renderer from a ref.
	const renderRef = useRef(m);
	renderRef.current = m;
	const [status, setStatus] = useState<NotificationStatus | null>(null);
	const [pending, setPending] = useState<'push' | 'test' | null>(null);
	const [pushTarget, setPushTarget] = useState<boolean | null>(null);
	/** Why the settings could not be loaded; every change answers with a toast. */
	const [error, setError] = useState<string | null>(null);
	const [loadingStatus, setLoadingStatus] = useState(true);
	const [device, setDevice] = useState<PushDeviceState | null>(null);
	const pendingRef = useRef(false);
	/** What the server has, and which change to a setting was the last: what an error goes back to. */
	const confirmedRef = useRef<NotificationStatus | null>(null);
	const lastChangeRef = useRef(new Map<string, object>());
	const notificationRequestKeysRef = useRef(new Map<string, string>());
	const loadStatusRequestIdRef = useRef(0);
	const pushResyncAttemptedKeyRef = useRef<string | null>(null);
	const encodedCode = encodeURIComponent(code);

	const loadStatus = useCallback(async (): Promise<void> => {
		const requestId = loadStatusRequestIdRef.current + 1;
		loadStatusRequestIdRef.current = requestId;
		setLoadingStatus(true);
		await saveQueue;
		const { endpoint } = await readPushDeviceState();
		const res = await apiFetch<NotificationStatus>(`/api/wg/${encodedCode}/notifications`, {
			memberId,
			...(endpoint ? { headers: { [PUSH_ENDPOINT_HEADER]: endpoint } } : {}),
		});
		if (requestId !== loadStatusRequestIdRef.current) return;

		if (res.ok) {
			confirmedRef.current = res.data;
			setStatus(res.data);
			setError(null);
		} else {
			setStatus(null);
			setError(
				renderRef.current(
					wgLoadError({ key: 'settings.notifications.loadLead' }, res.status, res.error),
				),
			);
		}
		setLoadingStatus(false);
	}, [encodedCode, memberId]);

	useEffect(() => {
		void loadStatus();
	}, [loadStatus]);

	const refreshDevice = useCallback(async (): Promise<void> => {
		setDevice(await readPushDeviceState());
	}, []);

	useEffect(() => {
		void refreshDevice();
	}, [refreshDevice]);

	// The browser permission changes outside the page (site settings, page-info popup).
	useEffect(() => {
		let cancelled = false;
		let permissionStatus: PermissionStatus | null = null;
		const onVisible = (): void => {
			if (document.visibilityState === 'visible') void refreshDevice();
		};
		const onChange = (): void => void refreshDevice();
		window.addEventListener('focus', onChange);
		document.addEventListener('visibilitychange', onVisible);
		try {
			navigator.permissions
				?.query({ name: 'notifications' })
				.then((result) => {
					if (cancelled) return;
					permissionStatus = result;
					result.addEventListener('change', onChange);
				})
				.catch(() => {});
		} catch {
			// Safari can throw for unsupported permission names.
		}
		return () => {
			cancelled = true;
			window.removeEventListener('focus', onChange);
			document.removeEventListener('visibilitychange', onVisible);
			permissionStatus?.removeEventListener('change', onChange);
		};
	}, [refreshDevice]);

	// Reconcile the server when the browser still has a live push subscription.
	const handoverDue = status !== null && isPushHandoverDue(status);
	useEffect(() => {
		let cancelled = false;
		async function syncPushSubscriptionState(): Promise<void> {
			if (!handoverDue) return;
			// An explicit "off" on this device must not be undone by a subscription another WG keeps.
			if (isPushOptedOut(memberId)) return;
			const resyncKey = `${code}:${memberId}`;
			if (pushResyncAttemptedKeyRef.current === resyncKey) return;
			pushResyncAttemptedKeyRef.current = resyncKey;
			if (!('serviceWorker' in navigator) || !('PushManager' in window)) return;
			let subscription: PushSubscription | null = null;
			try {
				const registration = await navigator.serviceWorker.getRegistration();
				if (!registration) return;
				const sub = await currentKeySubscription(registration);
				if (cancelled || !sub) return;
				subscription = sub;
			} catch {
				return;
			}
			if (!subscription) return;
			try {
				await persistExistingWebPushSubscription(code, memberId, subscription);
				if (cancelled) return;
				setStatus((prev) => prev && { ...prev, pushOptIn: true, deviceRegistered: true });
			} catch (err) {
				if (!cancelled) toast.error(renderRef.current(formatPushActivationError(err)));
			}
		}
		void syncPushSubscriptionState();
		return () => {
			cancelled = true;
		};
	}, [code, memberId, handoverDue, toast]);

	async function activatePush() {
		if (pendingRef.current) return;
		pendingRef.current = true;
		setPending('push');
		try {
			await subscribeWebPush(code, memberId);
			posthog.capture('push_enabled');
			setStatus((prev) => prev && { ...prev, pushOptIn: true, deviceRegistered: true });
			toast.success(t('pushOn'));
		} catch (err) {
			toast.error(m(formatPushActivationError(err)));
		} finally {
			pendingRef.current = false;
			setPending(null);
			void refreshDevice();
		}
	}

	async function deactivatePush() {
		if (pendingRef.current) return;
		pendingRef.current = true;
		setPending('push');
		try {
			await unsubscribeWebPush(code, memberId);
			pushResyncAttemptedKeyRef.current = `${code}:${memberId}`;
			setStatus((prev) => (prev ? { ...prev, pushOptIn: false } : prev));
			toast.success(t('pushOff'));
		} catch (err) {
			toast.error(m(formatPushDeactivationError(err)));
		} finally {
			pendingRef.current = false;
			setPending(null);
			void refreshDevice();
		}
	}

	/** Sends one change; if the server refuses, only this change goes back. */
	async function send(
		change: Partial<NotificationStatus>,
		keyUnavailableError: string,
	): Promise<void> {
		const undo = (): void =>
			setStatus((current) => {
				const confirmed = confirmedRef.current;
				if (!current || !confirmed) return current;
				// A later tap on the same setting is still in line and decides.
				const keys = (Object.keys(change) as Array<keyof NotificationStatus>).filter(
					(key) => lastChangeRef.current.get(key) === change,
				);
				return { ...current, ...Object.fromEntries(keys.map((key) => [key, confirmed[key]])) };
			});
		const requestKeyId = `patch:${JSON.stringify(change)}`;
		const idempotencyKey =
			notificationRequestKeysRef.current.get(requestKeyId) ?? createIdempotencyKey();
		if (!idempotencyKey) {
			undo();
			toast.error(keyUnavailableError);
			return;
		}
		notificationRequestKeysRef.current.set(requestKeyId, idempotencyKey);
		const res = await apiFetch<{ ok: true }>(`/api/wg/${encodedCode}/notifications`, {
			method: 'PATCH',
			memberId,
			headers: { 'Idempotency-Key': idempotencyKey },
			body: JSON.stringify(change),
		});
		if (res.ok || shouldReleaseIdempotencyKey(res.status, res.error)) {
			notificationRequestKeysRef.current.delete(requestKeyId);
		}
		if (res.ok) {
			if (confirmedRef.current) confirmedRef.current = { ...confirmedRef.current, ...change };
			return;
		}
		undo();
		toast.error(m(notificationSaveErrorMessage(res.status, res.error)));
	}

	function save(change: Partial<NotificationStatus>, keyUnavailableError: string): void {
		for (const key of Object.keys(change)) lastChangeRef.current.set(key, change);
		setStatus((current) => current && { ...current, ...change });
		saveQueue = saveQueue.then(() => send(change, keyUnavailableError)).catch(() => {});
	}

	/** Switches, chat level and chore lead time. */
	function setPreference(change: Partial<NotificationStatus>): void {
		haptic('selection');
		save(change, t('errors.keyPreference'));
	}

	function saveQuietHours(startHour: number | null, endHour: number | null): void {
		if (startHour !== null && startHour === endHour) {
			toast.error(t('quietEqual'));
			return;
		}
		save({ quietStartHour: startHour, quietEndHour: endHour }, t('errors.keyQuiet'));
	}

	async function sendTestNotification(): Promise<void> {
		if (pendingRef.current) return;
		pendingRef.current = true;
		setPending('test');
		const requestKeyId = 'test_notification';
		const idempotencyKey =
			notificationRequestKeysRef.current.get(requestKeyId) ?? createIdempotencyKey();
		if (!idempotencyKey) {
			pendingRef.current = false;
			setPending(null);
			toast.error(t('errors.keyTest'));
			return;
		}
		notificationRequestKeysRef.current.set(requestKeyId, idempotencyKey);
		try {
			const res = await apiFetch<{ ok: true }>(`/api/wg/${encodedCode}/notifications`, {
				method: 'POST',
				memberId,
				headers: { 'Idempotency-Key': idempotencyKey },
				body: JSON.stringify({ action: 'test_notification' }),
			});
			if (res.ok) {
				notificationRequestKeysRef.current.delete(requestKeyId);
				toast.success(t('testSent'));
			} else {
				if (shouldReleaseIdempotencyKey(res.status, res.error)) {
					notificationRequestKeysRef.current.delete(requestKeyId);
				}
				toast.error(m(notificationTestErrorMessage(res.status, res.error)));
				// The server drops dead subscriptions on send; the switch must show that.
				if (res.error === 'no_push_subscription') void loadStatus();
			}
		} finally {
			pendingRef.current = false;
			setPending(null);
		}
	}

	/** The switch thumb moves at once; after the browser prompt the real state counts. */
	function setPushEnabled(checked: boolean): void {
		if (pendingRef.current) return;
		setPushTarget(checked);
		void (checked ? activatePush() : deactivatePush()).finally(() => setPushTarget(null));
	}

	// The server flag belongs to the member; only a live subscription means this device gets pushes.
	const pushActive = status !== null && !handoverDue && (device === null || !!device.endpoint);
	const pushBlocked = device?.permission === 'denied';
	const pushUnsupported = device?.supported === false;

	return {
		status,
		pushActive,
		pushBlocked,
		pushUnsupported,
		pending,
		pushTarget,
		error,
		loadingStatus,
		loadStatus,
		setPushEnabled,
		setPreference,
		saveQuietHours,
		sendTestNotification,
	};
}
