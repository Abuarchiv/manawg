import type { ConfigContext, ExpoConfig } from 'expo/config';

/** The build workflow sets the number; every upload to a store needs a higher one. */
const build = Number.parseInt(process.env.BUILD_NUMBER ?? '1', 10);

export default ({ config }: ConfigContext): ExpoConfig => ({
	...config,
	name: config.name ?? 'ManaWG',
	slug: config.slug ?? 'manawg',
	ios: { ...config.ios, buildNumber: String(build) },
	android: { ...config.android, versionCode: build },
});
