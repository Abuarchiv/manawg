import { useEffect } from 'react';

/**
 * Fetches code that is only needed after a tap as soon as the page stands: the tap then opens at
 * once, and the service worker has it for offline use.
 */
export function usePreload(load: () => Promise<unknown>): void {
	useEffect(() => {
		if (navigator.onLine === false) return;
		void load().catch(() => undefined);
	}, [load]);
}
