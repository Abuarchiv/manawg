import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import type { ChatNotifyLevel } from '@/core/notifications/notification-preferences';
import { api } from '~/lib/api';
import { locale } from '~/lib/i18n';
import nativeMessages from '~/lib/native-messages';
import { createPushRegistry } from '~/lib/push-registry';
import type { Flat } from '~/lib/session';

/** The way the server reaches this phone. */
export const PUSH_TRANSPORT = Platform.OS === 'ios' ? 'apns' : 'fcm';

/** Whether this build may get push: `app.config.ts` knows how it was signed and configured. */
export const PUSH_IN_BUILD = Constants.expoConfig?.extra?.push?.[Platform.OS] === true;

// While the app is open, `expo-notifications` passes a message without a notification part of its own
// on to JavaScript and shows nothing on Android. The server sends such messages, so that a tap reaches
// the app; shown from here, they look and behave like the ones that arrive while it is closed.
if (Platform.OS === 'android')
	Notifications.addNotificationReceivedListener(({ request: { identifier, content, trigger } }) => {
		const message = trigger && 'remoteMessage' in trigger ? trigger.remoteMessage : null;
		if (!message || message.notification || !(content.title || content.body)) return;
		void Notifications.scheduleNotificationAsync({
			identifier,
			content: { title: content.title, body: content.body, data: content.data },
			trigger: { channelId: message.data.channelId ?? 'default' },
		}).catch(() => {});
	});

/** Without a connection Apple does not answer at all. */
const TOKEN_TIMEOUT_MS = 20_000;

const registry = createPushRegistry({
	readFlats: async () => (await api<{ wgs: Flat[] }>('/api/wg/mine')).wgs,
	storage: AsyncStorage,
	subscribe: (flat, endpoint) =>
		api(`/api/wg/${encodeURIComponent(flat.code)}/notifications`, {
			method: 'POST',
			memberId: flat.memberId,
			body: { action: 'push_subscribe', transport: PUSH_TRANSPORT, endpoint },
		}),
	unsubscribe: (flat, endpoint) =>
		api(`/api/wg/${encodeURIComponent(flat.code)}/notifications`, {
			method: 'POST',
			memberId: flat.memberId,
			body: { action: 'push_unsubscribe', endpoint },
		}),
});

/** The token of this phone; fails on a phone that gets none, such as one without Google Play. */
async function readToken(): Promise<string> {
	let timer: ReturnType<typeof setTimeout> | undefined;
	const late = new Promise<never>((_, reject) => {
		timer = setTimeout(() => reject(new Error('no push token')), TOKEN_TIMEOUT_MS);
	});
	try {
		return String((await Promise.race([Notifications.getDevicePushTokenAsync(), late])).data);
	} finally {
		clearTimeout(timer);
	}
}

/**
 * The two channels the server names. Android decides about sound per channel, and asks for
 * permission only once one exists.
 */
async function createChannels(): Promise<void> {
	if (Platform.OS !== 'android') return;
	const { pushChannel, pushChannelQuiet } = nativeMessages[locale];
	await Notifications.setNotificationChannelAsync('default', {
		name: pushChannel,
		importance: Notifications.AndroidImportance.HIGH,
	});
	await Notifications.setNotificationChannelAsync('quiet', {
		name: pushChannelQuiet,
		importance: Notifications.AndroidImportance.LOW,
	});
}

/** The switch as it stands: what was chosen here, and whether the phone allows it. */
export async function readPush(): Promise<{ chosen: boolean; allowed: boolean }> {
	if (!PUSH_IN_BUILD) return { chosen: false, allowed: false };
	const [chosen, { granted }] = await Promise.all([
		registry.isOn(),
		Notifications.getPermissionsAsync(),
	]);
	return { chosen, allowed: granted };
}

/** Asks the phone for permission and registers it in all flats of the account. */
export async function turnPushOn(flats: readonly Flat[]): Promise<'on' | 'blocked' | 'noToken'> {
	await createChannels();
	const { granted } = await Notifications.requestPermissionsAsync();
	if (!granted) {
		// Allowed later in the settings of the phone, push starts without another tap here.
		await registry.turnOn(flats, null);
		return 'blocked';
	}
	const token = await readToken().catch(() => null);
	if (!token) return 'noToken';
	await registry.turnOn(flats, token);
	return 'on';
}

export const turnPushOff = registry.turnOff;

/** Registers a new flat, account or token, as long as push is on here. What fails follows next time. */
export async function syncPush(flats: readonly Flat[], lost?: string): Promise<void> {
	// Reading the token alone lets the phone receive again what the server still sends to the account
	// before; only a registration in a flat ends that.
	if (flats.length === 0) return registry.leaveAll().catch(() => {});
	try {
		const { chosen, allowed } = await readPush();
		if (!chosen || !allowed) return;
		await createChannels();
		await registry.sync(flats, await readToken(), lost);
	} catch {}
}

/** Whether the server sends push to phones of this kind. A phone it has lost is registered again. */
export async function readPushServer(
	flat: Flat,
	flats: readonly Flat[],
): Promise<{ sends: boolean; chatLevel: ChatNotifyLevel }> {
	const { nativePush, deviceRegistered, notifyChatLevel } = await api<{
		nativePush?: { apns: boolean; fcm: boolean };
		deviceRegistered?: boolean;
		notifyChatLevel: ChatNotifyLevel;
	}>(`/api/wg/${encodeURIComponent(flat.code)}/notifications`, {
		memberId: flat.memberId,
		pushEndpoint: await registry.token(),
	});
	if (deviceRegistered === false) await syncPush(flats, flat.memberId);
	return { sends: nativePush?.[PUSH_TRANSPORT] === true, chatLevel: notifyChatLevel };
}

export const pushToken = registry.token;

/**
 * Forgets the registration at the end of a session. With `silence` push ends on the phone itself as
 * well, because the server may still send to it.
 */
export async function forgetPush(silence: boolean): Promise<void> {
	const token = await registry.forget();
	if (token && silence) await Notifications.unregisterForNotificationsAsync().catch(() => {});
}
