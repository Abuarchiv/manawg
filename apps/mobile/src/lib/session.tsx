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
import { AppState } from 'react-native';
import { normalizeCurrency } from '@/core/utils/money';
import { DEFAULT_TIME_ZONE, isTimeZone } from '@/core/validators/time-zone';
import { ApiError, api, setAccessHandlers } from '~/lib/api';
import { forgetKeptState, keepAnswers, keepFlats, readKeptState } from '~/lib/kept-state';
import { forgetLocale } from '~/lib/locale-sync';
import { forgetPush, pushToken } from '~/lib/push';
import { loadWaiting, setWaiting } from '~/lib/shopping-outbox';
import { forgetOutbox } from '~/lib/use-chat-outbox';

export type Flat = {
	id: string;
	memberId: string;
	name: string;
	code: string;
	/** What new entries of this flat are in. */
	currency: string;
	/** Where the days of the flat begin and end (IANA name). */
	timeZone: string;
};

type SessionState =
	| { status: 'loading' }
	/** The session could not be checked (offline, server down): neither signed in nor out. */
	| { status: 'unknown' }
	| { status: 'signedOut' }
	| {
			status: 'signedIn';
			flats: Flat[];
			flat: Flat | null;
			/** From the phone; the server has not answered yet. */
			kept?: boolean;
			/** Name of the flat that closed because the person is no longer part of it. */
			lostFlat?: string;
			/** The flat that was open before the person asked for the list; back leads to it. */
			leftFlat?: Flat;
	  };

type Session = {
	state: SessionState;
	/**
	 * Reads the account's flats again; `openCode` opens that flat afterwards. Without it the open flat
	 * stays open, or the list of flats when none is.
	 */
	refresh: (openCode?: string) => Promise<void>;
	openFlat: (flat: Flat | null) => void;
	signOut: () => Promise<void>;
	/** Deletes the account; `pending` while the sign-in service has not confirmed it yet. */
	deleteAccount: () => Promise<'completed' | 'pending'>;
};

const LAST_FLAT_KEY = 'manawg:last-flat';

const SessionContext = createContext<Session | null>(null);

/** A server without a currency per flat leaves it out; its flats are in euro. */
async function readFlats(): Promise<Flat[]> {
	const { wgs } = await api<{
		wgs: (Omit<Flat, 'currency' | 'timeZone'> & { currency?: string; timeZone?: string })[];
	}>('/api/wg/mine');
	return wgs.map((flat) => ({
		...flat,
		currency: normalizeCurrency(flat.currency),
		// A server from before the setting does not send it, and an engine may not know a new zone.
		timeZone: isTimeZone(flat.timeZone) ? flat.timeZone : DEFAULT_TIME_ZONE,
	}));
}

export function SessionProvider({ children }: { children: ReactNode }) {
	const queryClient = useQueryClient();
	const [state, setState] = useState<SessionState>({ status: 'loading' });
	// A slow answer must not overwrite the result of a later sign-in or sign-out.
	const generation = useRef(0);

	const open = useRef<Flat | null>(null);
	const signedIn = useRef(false);
	const leaving = useRef(false);
	/** The refresh that opens a flat, while it runs. */
	const opening = useRef(0);

	useEffect(() => {
		open.current = state.status === 'signedIn' ? state.flat : null;
		signedIn.current = state.status === 'signedIn';
	}, [state]);

	/** `silence` when the server may still send push to this phone. */
	const endSession = useCallback(
		(silence = false) => {
			generation.current += 1;
			opening.current = 0;
			queryClient.clear();
			void forgetKeptState();
			void forgetPush(silence);
			void forgetLocale();
			void forgetOutbox().catch(() => {});
			setState({ status: 'signedOut' });
		},
		[queryClient],
	);

	const refresh = useCallback(
		async (openCode?: string) => {
			// It brings the list as well, and starting over would lose which flat to open.
			if (!openCode && opening.current) return;
			generation.current += 1;
			const current = generation.current;
			if (openCode) opening.current = current;
			const stays = signedIn.current && !openCode;
			try {
				const flats = await readFlats();
				const code = openCode ?? (await AsyncStorage.getItem(LAST_FLAT_KEY));
				if (current !== generation.current) return;
				// Read only now: the person may have opened another flat while the answer was on its way.
				const before = open.current;
				const flat = stays
					? flats.find((item) => item.id === before?.id)
					: (flats.find((item) => item.code === code) ??
						(flats.length === 1 ? flats[0] : undefined));
				if (flat) void AsyncStorage.setItem(LAST_FLAT_KEY, flat.code);
				void keepFlats(flats);
				setState((previous) => {
					const lostFlat =
						stays && !flat
							? (before?.name ?? (previous.status === 'signedIn' ? previous.lostFlat : undefined))
							: undefined;
					const left = previous.status === 'signedIn' ? previous.leftFlat?.id : undefined;
					const leftFlat = flat ? undefined : flats.find((item) => item.id === left);
					return {
						status: 'signedIn',
						flats,
						flat: flat ?? null,
						...(lostFlat ? { lostFlat } : {}),
						...(leftFlat ? { leftFlat } : {}),
					};
				});
				if (stays && before && !flat) {
					void AsyncStorage.removeItem(LAST_FLAT_KEY);
					queryClient.removeQueries({ queryKey: ['flat', before.code] });
				}
			} catch (error) {
				if (current !== generation.current) return;
				if (error instanceof ApiError && error.status === 401) endSession(true);
				else
					setState((previous) =>
						previous.status === 'signedIn' ? previous : { status: 'unknown' },
					);
			} finally {
				if (opening.current === current) opening.current = 0;
			}
		},
		[endSession, queryClient],
	);

	const openFlat = useCallback((flat: Flat | null) => {
		open.current = flat;
		if (flat) void AsyncStorage.setItem(LAST_FLAT_KEY, flat.code);
		else void AsyncStorage.removeItem(LAST_FLAT_KEY);
		setState((previous) =>
			previous.status === 'signedIn'
				? {
						status: 'signedIn',
						flats: previous.flats,
						flat,
						...(!flat && previous.flat ? { leftFlat: previous.flat } : {}),
					}
				: previous,
		);
	}, []);

	/** Leaves a flat that refuses its member, or follows it when only its code has changed. */
	const leaveFlat = useCallback(
		async (memberId: string) => {
			const lost = open.current;
			// Every open request of the flat fails the same way; the first one is enough.
			if (lost?.memberId !== memberId || leaving.current) return;
			leaving.current = true;
			generation.current += 1;
			const current = generation.current;
			const flats = await readFlats().catch(() => null);
			leaving.current = false;
			// A newer answer has settled it, or the person has gone to another flat.
			const here = open.current;
			if (current !== generation.current || (here && here.id !== lost.id)) return;
			const found = flats?.find((flat) => flat.id === lost.id);
			if (found?.code === lost.code && found.memberId === lost.memberId) return;
			// Someone who has gone to the list meanwhile stays there.
			const next = (here && found) ?? null;
			if (next) void AsyncStorage.setItem(LAST_FLAT_KEY, next.code);
			else void AsyncStorage.removeItem(LAST_FLAT_KEY);
			if (flats) void keepFlats(flats);
			setState((previous) =>
				previous.status === 'signedIn'
					? {
							status: 'signedIn',
							flats: flats ?? previous.flats.filter((flat) => flat.id !== lost.id),
							flat: next,
							...(found ? {} : { lostFlat: lost.name }),
						}
					: previous,
			);
			queryClient.removeQueries({ queryKey: ['flat', lost.code] });
			if (!found) void forgetOutbox(lost.memberId).catch(() => {});
		},
		[queryClient],
	);

	const signOut = useCallback(async () => {
		const pushEndpoint = await pushToken();
		const { pushRemoved } = await api<{ pushRemoved?: boolean }>('/api/auth/sign-out', {
			method: 'POST',
			body: pushEndpoint ? { pushEndpoint } : {},
		});
		await AsyncStorage.removeItem(LAST_FLAT_KEY);
		setWaiting(() => []);
		endSession(pushRemoved === false);
	}, [endSession]);

	const deleteAccount = useCallback(async () => {
		const { status } = await api<{ status: 'completed' | 'pending' }>('/api/account', {
			method: 'DELETE',
		});
		// The answer took the session cookies back, so there is nothing left to sign out of.
		void AsyncStorage.removeItem(LAST_FLAT_KEY);
		setWaiting(() => []);
		endSession();
		return status;
	}, [endSession]);

	useEffect(() => {
		setAccessHandlers({
			sessionEnded: () => endSession(true),
			membershipLost: (memberId) => void leaveFlat(memberId),
		});
		const start = async () => {
			const [kept, code] = await Promise.all([
				readKeptState(queryClient),
				AsyncStorage.getItem(LAST_FLAT_KEY).catch(() => null),
				loadWaiting(),
			]);
			if (kept.length > 0) {
				const flat =
					kept.find((item) => item.code === code) ?? (kept.length === 1 ? kept[0] : undefined);
				// At once, so that the answer below finds the flat open.
				open.current = flat ?? null;
				signedIn.current = true;
				setState({ status: 'signedIn', flats: kept, flat: flat ?? null, kept: true });
			}
			await refresh();
		};
		void start();
		return keepAnswers(queryClient);
	}, [endSession, leaveFlat, refresh, queryClient]);

	// The admin may change the flat's currency on another device, and new entries are sent with it;
	// the list of flats may have grown in the browser.
	useEffect(() => {
		const subscription = AppState.addEventListener('change', (status) => {
			if (status === 'active' && signedIn.current) void refresh();
		});
		return () => subscription.remove();
	}, [refresh]);

	const session = useMemo(
		() => ({ state, refresh, openFlat, signOut, deleteAccount }),
		[state, refresh, openFlat, signOut, deleteAccount],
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
