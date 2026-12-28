import { useEffect } from 'react';
import { AppState } from 'react-native';
import { syncLocale } from '~/lib/locale-sync';
import { syncPush } from '~/lib/push';
import { useSession } from '~/lib/session';

/** Keeps the server up to date about this phone: its language, and where it wants push. */
export function useAccountSync(): void {
	const { state } = useSession();
	const flats = state.status === 'signedIn' ? state.flats : null;
	useEffect(() => {
		if (!flats) return;
		void syncLocale();
		void syncPush(flats);
		// Back from the settings of the phone, where notifications may be allowed now.
		const change = AppState.addEventListener('change', (status) => {
			if (status === 'active') void syncPush(flats);
		});
		return () => change.remove();
	}, [flats]);
}
