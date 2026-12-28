import AsyncStorage from '@react-native-async-storage/async-storage';
import { api } from '~/lib/api';
import { locale } from '~/lib/i18n';

const LOCALE_KEY = 'manawg:account-locale';

/**
 * Tells the account the language of this phone, in which the server writes notifications and mails:
 * once after a sign-in, and when the phone's language changes. A choice made in the web app since
 * then stays.
 */
export async function syncLocale(): Promise<void> {
	try {
		if ((await AsyncStorage.getItem(LOCALE_KEY)) === locale) return;
		await api('/api/account', { method: 'PATCH', body: { locale } });
		await AsyncStorage.setItem(LOCALE_KEY, locale);
	} catch {}
}

export async function forgetLocale(): Promise<void> {
	await AsyncStorage.removeItem(LOCALE_KEY).catch(() => {});
}
