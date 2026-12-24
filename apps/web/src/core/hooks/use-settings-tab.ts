import { useSyncExternalStore } from 'react';
import { getSettingsTabFromHash } from '@/core/guards/settings-tabs';

function subscribe(onChange: () => void): () => void {
	window.addEventListener('hashchange', onChange);
	return () => window.removeEventListener('hashchange', onChange);
}

/** The open page of the settings. `PageLink` announces a change, the browser's back button does so by itself. */
export function useSettingsTab() {
	return useSyncExternalStore(
		subscribe,
		() => getSettingsTabFromHash(window.location.hash),
		() => 'profile' as const,
	);
}
