import { Platform } from 'react-native';

import { locale } from '~/lib/i18n';

const OFFICIAL_APP = 'https://app.manawg.com';
const OFFICIAL_SITE = 'https://manawg.com';

const withoutSlash = (url: string | undefined) => url?.trim().replace(/\/$/, '') ?? '';

/** The ManaWG server the app talks to; a self-hosted build sets `EXPO_PUBLIC_API_URL`. */
export const API_URL = withoutSlash(process.env.EXPO_PUBLIC_API_URL) || OFFICIAL_APP;

const isOfficial = API_URL === OFFICIAL_APP;

/** Where people get a newer version. */
export const UPDATE_URL =
	withoutSlash(process.env.EXPO_PUBLIC_UPDATE_URL) ||
	(Platform.OS === 'android'
		? `${OFFICIAL_SITE}${locale === 'de' ? '' : '/en'}/android`
		: OFFICIAL_SITE);

/** Site with the operator's legal pages; without one there is nothing to link. */
const LEGAL_SITE =
	withoutSlash(process.env.EXPO_PUBLIC_LEGAL_URL) || (isOfficial ? OFFICIAL_SITE : null);

/** The same paths as `legalUrl` of the web app: only manawg.com has English pages. */
const LEGAL_PATHS = {
	privacy: { de: '/datenschutz', en: '/en/privacy' },
	terms: { de: '/agb', en: '/en/terms' },
	imprint: { de: '/impressum', en: '/en/legal-notice' },
};

/** Privacy policy, terms or imprint of whoever runs the server; null if none is configured. */
export function legalUrl(page: keyof typeof LEGAL_PATHS): string | null {
	if (!LEGAL_SITE) return null;
	const english = locale !== 'de' && LEGAL_SITE === OFFICIAL_SITE;
	return LEGAL_SITE + LEGAL_PATHS[page][english ? 'en' : 'de'];
}

/** Address for questions and problems; null if none is configured. */
export function supportEmail(): string | null {
	return process.env.EXPO_PUBLIC_SUPPORT_EMAIL?.trim() || (isOfficial ? 'info@manawg.com' : null);
}
