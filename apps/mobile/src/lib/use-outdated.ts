import Constants from 'expo-constants';
import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { API_URL } from '~/lib/config';
import { isOutdated } from '~/lib/update-gate';

/**
 * Asks the server for the oldest version it supports, at the start and each time the app comes
 * back to the front. Without an answer the app goes on as before.
 */
export function useOutdated(): boolean {
	const [outdated, setOutdated] = useState(false);
	useEffect(() => {
		async function check() {
			try {
				const response = await fetch(`${API_URL}/api/health`, { credentials: 'omit' });
				// A server with a problem answers 503, and still says which version it wants.
				const { minAppVersion } = (await response.json()) as { minAppVersion?: unknown };
				if (minAppVersion === undefined) return;
				setOutdated(isOutdated(Constants.expoConfig?.version ?? '', minAppVersion));
			} catch {}
		}
		void check();
		const change = AppState.addEventListener('change', (status) => {
			if (status === 'active') void check();
		});
		return () => change.remove();
	}, []);
	return outdated;
}
