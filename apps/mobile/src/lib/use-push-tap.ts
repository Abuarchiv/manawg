import { useQueryClient } from '@tanstack/react-query';
import * as Notifications from 'expo-notifications';
import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';
import { type PushTarget, pushTarget } from '~/lib/push-target';
import { useSession } from '~/lib/session';

/** The web preview has no notifications to tap. */
const useLastResponse =
	Platform.OS === 'web' ? () => null : Notifications.useLastNotificationResponse;

/** Opens what a tapped notification is about, also when the tap started the app. */
export function usePushTap(): void {
	const router = useRouter();
	const queryClient = useQueryClient();
	const { state, openFlat } = useSession();
	const response = useLastResponse();
	const [target, setTarget] = useState<PushTarget | null>(null);
	/** The pages of the flat that was open before do not fit the new one. */
	const changedFlat = useRef(false);

	useEffect(() => {
		if (!response) return;
		const { url } = response.notification.request.content.data ?? {};
		setTarget(typeof url === 'string' ? pushTarget(url) : null);
		Notifications.clearLastNotificationResponse();
	}, [response]);

	useEffect(() => {
		// A tap waits for the session, and after its end for the next sign-in.
		if (!target || state.status !== 'signedIn') return;
		if (state.flat?.code !== target.code) {
			const flat = state.flats.find((item) => item.code === target.code);
			if (!flat) {
				// The flats on the phone may be older than the notification.
				if (!state.kept) setTarget(null);
				return;
			}
			changedFlat.current = true;
			// Comes back here with that flat open.
			return openFlat(flat);
		}
		// The lists on the phone are older than the notification.
		void queryClient.invalidateQueries({ queryKey: ['flat', target.code] });
		const { route, message } = target;
		const entry = /^\/(chore|expense|post|event)\//.test(route);
		if (route === '/chat') {
			router.dismissTo({ pathname: '/chat', params: message ? { message } : {} });
		} else if (!entry || changedFlat.current) router.dismissTo(entry ? '/' : route);
		if (entry) router.navigate(route);
		changedFlat.current = false;
		setTarget(null);
	}, [target, state, openFlat, router, queryClient]);
}
