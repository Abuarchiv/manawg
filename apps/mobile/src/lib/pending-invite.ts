import AsyncStorage from '@react-native-async-storage/async-storage';
import { isInviteToken } from '@/core/utils/invite-token';

const PENDING_KEY = 'manawg:pending-invite';
/** As long as the mailed code works; later, whoever signs in on this phone opens the link again. */
const PENDING_MS = 60 * 60 * 1000;

/** Keeps an invitation while its guest signs up, also when the app is closed for the mailed code. */
export async function savePendingInvite(token: string): Promise<void> {
	await AsyncStorage.setItem(PENDING_KEY, `${token} ${Date.now()}`).catch(() => {});
}

/** The invitation that waits for the sign-in, if there is one. */
export async function pendingInvite(): Promise<string | null> {
	const stored = await AsyncStorage.getItem(PENDING_KEY).catch(() => null);
	const [token = '', at] = stored?.split(' ') ?? [];
	return isInviteToken(token) && Date.now() - Number(at) < PENDING_MS ? token : null;
}

/** Hands the waiting invitation out once. */
export async function takePendingInvite(): Promise<string | null> {
	const token = await pendingInvite();
	await AsyncStorage.removeItem(PENDING_KEY).catch(() => {});
	return token;
}
