import type { ConfigContext, ExpoConfig } from 'expo/config';

/** The build workflow sets the number; every upload to a store needs a higher one. */
const build = Number.parseInt(process.env.BUILD_NUMBER ?? '1', 10);

/** Invitation links of this server open the app. Both systems only check a host with HTTPS on its usual port. */
const server = new URL(process.env.EXPO_PUBLIC_API_URL?.trim() || 'https://app.manawg.com');
const linkHost = server.protocol === 'https:' && !server.port ? server.hostname : null;

/** A free Apple ID cannot sign an app that opens links or gets push, so such a build leaves both out. */
const freeAppleTeam = process.env.APPLE_FREE_TEAM === '1';

/** Path to the file of the Firebase project; without it the Android app builds, but gets no push. */
const googleServicesFile = process.env.GOOGLE_SERVICES_JSON?.trim();

export default ({ config }: ConfigContext): ExpoConfig => ({
	...config,
	name: config.name ?? 'ManaWG',
	slug: config.slug ?? 'manawg',
	ios: {
		...config.ios,
		buildNumber: String(build),
		...(linkHost && !freeAppleTeam ? { associatedDomains: [`applinks:${linkHost}`] } : {}),
	},
	android: {
		...config.android,
		versionCode: build,
		...(googleServicesFile ? { googleServicesFile } : {}),
		...(linkHost
			? {
					intentFilters: [
						{
							action: 'VIEW',
							autoVerify: true,
							data: [{ scheme: 'https', host: linkHost, pathPrefix: '/invite/' }],
							category: ['BROWSABLE', 'DEFAULT'],
						},
					],
				}
			: {}),
	},
	plugins: [
		...(config.plugins ?? []),
		[
			'expo-notifications',
			{
				icon: './assets/notification-icon.png',
				color: '#0a6938',
				enableRemoteNotifications: !freeAppleTeam,
			},
		],
	],
	// Tells the switch in the app whether this build can get push at all.
	extra: { ...config.extra, push: { ios: !freeAppleTeam, android: Boolean(googleServicesFile) } },
});
