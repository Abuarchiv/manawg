import type { ConfigContext, ExpoConfig } from 'expo/config';
import {
	AndroidConfig,
	withAndroidColors,
	withAndroidColorsNight,
	withAndroidStyles,
} from 'expo/config-plugins';

/** The build workflow sets the number; every upload to a store needs a higher one. */
const build = Number.parseInt(process.env.BUILD_NUMBER ?? '1', 10);

/** Invitation links of this server open the app. Both systems only check a host with HTTPS on its usual port. */
const server = new URL(process.env.EXPO_PUBLIC_API_URL?.trim() || 'https://app.manawg.com');
const linkHost = server.protocol === 'https:' && !server.port ? server.hostname : null;

/** A free Apple ID cannot sign an app that opens links or gets push, so such a build leaves both out. */
const freeAppleTeam = process.env.APPLE_FREE_TEAM === '1';

/** Path to the file of the Firebase project; without it the Android app builds, but gets no push. */
const googleServicesFile = process.env.GOOGLE_SERVICES_JSON?.trim();

/**
 * The questions before something is deleted are the system's. Without these values they come in
 * the look of 2014: square corners and capitals in teal, which also colours the cursor handles.
 */
function withAndroidLook(config: ExpoConfig): ExpoConfig {
	const { Colors, Styles } = AndroidConfig;
	const light = withAndroidColors(config, (mod) => {
		Colors.assignColorValue(mod.modResults, { name: 'ink', value: '#17181a' });
		Colors.assignColorValue(mod.modResults, { name: 'dialog', value: '#ffffff' });
		return mod;
	});
	const night = withAndroidColorsNight(light, (mod) => {
		Colors.assignColorValue(mod.modResults, { name: 'ink', value: '#f6f5f2' });
		Colors.assignColorValue(mod.modResults, { name: 'dialog', value: '#222224' });
		return mod;
	});
	return withAndroidStyles(night, (mod) => {
		const set = (parent: { name: string; parent?: string }, values: Record<string, string>) => {
			for (const [name, value] of Object.entries(values))
				Styles.assignStylesValue(mod.modResults, { add: true, parent, name, value });
		};
		set(Styles.getAppThemeGroup(), {
			colorAccent: '@color/ink',
			colorBackgroundFloating: '@color/dialog',
			dialogCornerRadius: '28dp',
			buttonBarButtonStyle: '@style/DialogButton',
		});
		set(
			{ name: 'DialogButton', parent: 'Widget.AppCompat.Button.ButtonBar.AlertDialog' },
			{ 'android:textAllCaps': 'false', 'android:letterSpacing': '0' },
		);
		return mod;
	});
}

const appConfig = ({ config }: ConfigContext): ExpoConfig => ({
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

export default (context: ConfigContext) => withAndroidLook(appConfig(context));
