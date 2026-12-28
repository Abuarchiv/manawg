import { useQuery } from '@tanstack/react-query';
import Constants from 'expo-constants';
import { Platform } from 'react-native';
import { API_URL } from '~/lib/config';
import { isOlder } from '~/lib/update-gate';

const CURRENT = Constants.expoConfig?.version ?? '';

/**
 * Asks the server which versions it supports and offers, at the start and each time the app comes
 * back to the front. Without an answer the app goes on as before.
 */
export function useAppVersion(): { outdated: boolean; updateReady: boolean } {
	const { data } = useQuery({
		queryKey: ['app-version'],
		queryFn: async () => {
			const response = await fetch(`${API_URL}/api/health`, { credentials: 'omit' });
			// A server with a problem answers 503, and still says which version it wants.
			return (await response.json()) as { minAppVersion?: unknown; latestAndroidVersion?: unknown };
		},
	});
	return {
		outdated: isOlder(CURRENT, data?.minAppVersion),
		// Only the Android app is a file people have to fetch themselves.
		updateReady: Platform.OS === 'android' && isOlder(CURRENT, data?.latestAndroidVersion),
	};
}
