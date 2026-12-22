import AsyncStorage from '@react-native-async-storage/async-storage';
import { useQueryClient } from '@tanstack/react-query';
import {
	createContext,
	type ReactNode,
	use,
	useCallback,
	useEffect,
	useMemo,
	useRef,
	useState,
} from 'react';
import { ApiError, api, setSessionEndedHandler } from '~/lib/api';

export type Flat = { id: string; memberId: string; name: string; code: string };

type SessionState =
	| { status: 'loading' }
	/** The session could not be checked (offline, server down): neither signed in nor out. */
	| { status: 'unknown' }
	| { status: 'signedOut' }
	| { status: 'signedIn'; flats: Flat[]; flat: Flat | null };

type Session = {
	state: SessionState;
	/** Reads the account's flats again; `openCode` opens that flat afterwards. */
	refresh: (openCode?: string) => Promise<void>;
	openFlat: (flat: Flat | null) => void;
	signOut: () => Promise<void>;
};

const LAST_FLAT_KEY = 'manawg:last-flat';

const SessionContext = createContext<Session | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
	const queryClient = useQueryClient();
	const [state, setState] = useState<SessionState>({ status: 'loading' });
	// A slow answer must not overwrite the result of a later sign-in or sign-out.
	const generation = useRef(0);

	const endSession = useCallback(() => {
		generation.current += 1;
		queryClient.clear();
		setState({ status: 'signedOut' });
	}, [queryClient]);

	const refresh = useCallback(
		async (openCode?: string) => {
			generation.current += 1;
			const current = generation.current;
			try {
				const { wgs: flats } = await api<{ wgs: Flat[] }>('/api/wg/mine');
				const code = openCode ?? (await AsyncStorage.getItem(LAST_FLAT_KEY));
				if (current !== generation.current) return;
				const flat =
					flats.find((item) => item.code === code) ?? (flats.length === 1 ? flats[0] : null);
				if (flat) void AsyncStorage.setItem(LAST_FLAT_KEY, flat.code);
				setState({ status: 'signedIn', flats, flat: flat ?? null });
			} catch (error) {
				if (current !== generation.current) return;
				if (error instanceof ApiError && error.status === 401) endSession();
				else
					setState((previous) =>
						previous.status === 'signedIn' ? previous : { status: 'unknown' },
					);
			}
		},
		[endSession],
	);

	const openFlat = useCallback((flat: Flat | null) => {
		if (flat) void AsyncStorage.setItem(LAST_FLAT_KEY, flat.code);
		else void AsyncStorage.removeItem(LAST_FLAT_KEY);
		setState((previous) => (previous.status === 'signedIn' ? { ...previous, flat } : previous));
	}, []);

	const signOut = useCallback(async () => {
		await api('/api/auth/sign-out', { method: 'POST', body: {} });
		await AsyncStorage.removeItem(LAST_FLAT_KEY);
		endSession();
	}, [endSession]);

	useEffect(() => {
		setSessionEndedHandler(endSession);
		void refresh();
	}, [endSession, refresh]);

	const session = useMemo(
		() => ({ state, refresh, openFlat, signOut }),
		[state, refresh, openFlat, signOut],
	);
	return <SessionContext value={session}>{children}</SessionContext>;
}

export function useSession(): Session {
	const session = use(SessionContext);
	if (!session) throw new Error('useSession needs a SessionProvider');
	return session;
}

/** The open flat. Only for screens behind the flat guard in `app/_layout.tsx`. */
export function useFlat(): Flat {
	const { state } = useSession();
	const flat = state.status === 'signedIn' ? state.flat : null;
	// The guard removes the screens one render after the flat closes; they keep the last one.
	const [last, setLast] = useState(flat);
	if (flat && flat !== last) setLast(flat);
	const current = flat ?? last;
	if (!current) throw new Error('useFlat needs an open flat');
	return current;
}
