/** The ManaWG server the app talks to; a self-hosted build sets `EXPO_PUBLIC_API_URL`. */
export const API_URL = (process.env.EXPO_PUBLIC_API_URL ?? 'https://app.manawg.com').replace(
	/\/$/,
	'',
);
