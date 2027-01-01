'use client';

import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import type { ReactNode } from 'react';
import {
	createContext,
	useCallback,
	useContext,
	useEffect,
	useMemo,
	useReducer,
	useRef,
	useState,
} from 'react';
import { EntryFrame } from '@/components/entry/EntryFrame';
import { Button, buttonVariants } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Spinner } from '@/components/ui/spinner';
import type { SessionMember } from '@/core/auth/local-account';
import type { WgChangeVersions } from '@/core/db/change-versions';
import {
	subscribeOnline,
	subscribeVisibility,
	useOnlineStatus,
} from '@/core/hooks/use-online-status';
import { DEFAULT_TIME_ZONE, isTimeZone } from '@/core/validators/time-zone';
import { memberColors } from './MemberAvatar';
import { SkeletonRows } from './SkeletonRows';
import { useMembersPolling, useMembersRefresh } from './use-members-refresh';
import { useMembershipLost } from './use-membership-lost';
import { useOfflineAutoSync, useSyncOnFocusAndOnline } from './use-offline-auto-sync';
import { useSessionMember } from './use-session-member';
import { initWgSessionState, type WgAuthRef, wgSessionReducer } from './wg-session-state';

export interface WgSummary {
	id: string;
	name: string;
	shareCode: string;
	/** What new amounts are in; saved ones carry their own. */
	currency: string;
	/** Days, repeats and reminders of the flat follow it, wherever the device is. */
	timeZone: string;
}

export interface Member {
	id: string;
	name: string;
	color?: string | null;
	// false when the member has moved out ("Auszug"). The context always holds
	// the full roster so history and balances keep resolving names; choice UIs
	// (identity picker, dropdowns, chore rotation) filter to active members.
	active: boolean;
	// Optional: E2E fixtures and older responses omit them.
	isAdmin?: boolean;
	// false when the account behind the member is gone (e.g. deleted account).
	hasAccount?: boolean;
	joinedAt?: string;
}

interface WgContextValue {
	wg: WgSummary;
	members: Member[];
	identity: SessionMember;
	refreshMembers: () => Promise<void>;
	// Whether the caller is the WG admin: UI gating only (deactivate/
	// reactivate buttons, chat admin-delete). Every mutation re-checks
	// server-side, so this being stale/spoofed can't grant real access.
	isAdmin: boolean;
	/** The account session is confirmed; background work that needs it (tab warmup) waits for it. */
	accountReady: boolean;
}

const WgContext = createContext<WgContextValue | null>(null);

interface Props {
	wg: WgSummary;
	members: Member[];
	/** The WG's change versions read with the server render; the change poll's baseline. */
	changeVersions?: WgChangeVersions | null | undefined;
	initialIdentity?: SessionMember | undefined;
	/** Server-verified admin flag; only meaningful together with initialIdentity.authUserId. */
	initialIsAdmin?: boolean | undefined;
	children: ReactNode;
}

export function WgContextProvider({
	wg: received,
	members: initialMembers,
	changeVersions = null,
	initialIdentity,
	initialIsAdmin,
	children,
}: Props) {
	const t = useTranslations('shell.wgProvider');
	const router = useRouter();
	// An older browser may not know a new zone, and every date on the page would throw.
	const wg = useMemo(
		() => (isTimeZone(received.timeZone) ? received : { ...received, timeZone: DEFAULT_TIME_ZONE }),
		[received],
	);
	// The WG layout resolved the Supabase session and membership on the server
	// (authUserId is only set there). Start ready instead of waiting for
	// the /api/wg/[code] lookup; it still revalidates in the background and
	// clears everything once the session ends.
	const serverVerified = Boolean(initialIdentity?.authUserId);
	const [members, setMembers] = useState<Member[]>(initialMembers);
	const [session, dispatch] = useReducer(wgSessionReducer, undefined, () =>
		initWgSessionState(initialIdentity, initialIsAdmin),
	);
	const { identity, isAdmin, accountReady, memberLoaded, memberLoadError, sessionEnded } = session;
	const auth = useRef<WgAuthRef>({
		userId: initialIdentity?.authUserId ?? null,
		generation: 0,
		syncAbort: null,
	});
	const encodedShareCode = encodeURIComponent(wg.shareCode);

	const { hydrated, loadSessionMember } = useSessionMember({
		wg,
		initialIdentity,
		auth,
		dispatch,
	});

	useMembershipLost({ wgId: wg.id, encodedShareCode, auth, dispatch });

	const refreshMembers = useMembersRefresh({
		encodedShareCode,
		identity,
		accountReady,
		serverVerified,
		auth,
		setMembers,
		dispatch,
	});

	const colors = useMemo(() => memberColors(members.map((member) => member.name)), [members]);
	// Sheets and dialogs hang at the body, outside the element that carries the colours.
	useEffect(() => {
		const { style } = document.documentElement;
		for (const [name, color] of Object.entries(colors)) style.setProperty(name, color);
		return () => {
			for (const name of Object.keys(colors)) style.removeProperty(name);
		};
	}, [colors]);

	const value = useMemo<WgContextValue | null>(() => {
		if (!identity) return null;
		// The roster is the source of truth for names, so a rename shows up in the identity too.
		const rosterName = members.find((m) => m.id === identity.memberId)?.name;
		const current =
			rosterName && rosterName !== identity.name ? { ...identity, name: rosterName } : identity;
		return { wg, members, identity: current, refreshMembers, isAdmin, accountReady };
	}, [wg, members, identity, refreshMembers, isAdmin, accountReady]);

	// Hook order is effect order: the sync interval, the members poll, then the
	// online/focus sync listeners, so shared visibility/online events fire them in that order.
	const sync = useOfflineAutoSync({
		shareCode: wg.shareCode,
		identity,
		accountReady,
		auth,
	});
	useMembersPolling(
		encodedShareCode,
		identity && accountReady ? identity.memberId : null,
		changeVersions,
		refreshMembers,
		// Changed by the admin meanwhile: the data has moved along, so the page has to count in it too.
		(timeZone) => {
			if (timeZone !== received.timeZone) router.refresh();
		},
	);
	useSyncOnFocusAndOnline(sync, identity, accountReady);

	// Retry in place: the alert stays mounted while the request runs (keepCurrentContext keeps the
	// skeleton away), so the button can show its busy state instead of the page flashing.
	const [retrying, setRetrying] = useState(false);
	const retryingRef = useRef(false);
	const retryMemberLoad = useCallback(async () => {
		const userId = auth.current.userId;
		if (!userId) {
			window.location.reload();
			return;
		}
		if (retryingRef.current) return;
		retryingRef.current = true;
		setRetrying(true);
		try {
			await loadSessionMember(userId, auth.current.generation, true);
		} finally {
			retryingRef.current = false;
			setRetrying(false);
		}
	}, [loadSessionMember]);
	const online = useOnlineStatus();

	// The error heals itself once the connection is back or the app returns to the foreground.
	useEffect(() => {
		if (!memberLoadError) return;
		const offOnline = subscribeOnline(() => void retryMemberLoad());
		const offVisible = subscribeVisibility((visible) => {
			if (visible) void retryMemberLoad();
		});
		return () => {
			offOnline();
			offVisible();
		};
	}, [memberLoadError, retryMemberLoad]);

	// A server-verified session already carries the identity, so the shell and page render
	// in the SSR HTML; only the localStorage path has to wait for the mount effect.
	if (!memberLoaded || (!hydrated && !serverVerified)) {
		// Static skeleton shell instead of null: the SSR/first-paint output keeps
		// the document structure (<main> landmark, app background) while the
		// client hydrates. Fully static markup, no dynamic
		// values, so hydration cannot mismatch.
		return (
			<div className="min-h-svh bg-background" aria-busy="true">
				<main id="main" tabIndex={-1} className="focus:outline-none">
					<div
						className="mx-auto flex w-full max-w-[var(--app-frame-width)] flex-col gap-6 px-5 pt-[calc(env(safe-area-inset-top)+0.5rem)]"
						aria-label={t('loading')}
						role="status"
					>
						{/* The bar at the top: title and the own face. */}
						<span aria-hidden className="flex items-center gap-2.5 pb-1.5">
							<Skeleton className="mr-auto h-7 w-36 rounded-full" />
							<Skeleton className="size-11 rounded-full" />
						</span>
						<SkeletonRows />
					</div>
				</main>
			</div>
		);
	}

	if (memberLoadError || retrying) {
		return (
			<EntryFrame
				mainRef={focusOnMount}
				title={t('notLoaded')}
				description={online ? t('loadFailed') : t('offlineWaiting')}
				photo="lyre"
				tall
			>
				<Button
					type="button"
					size="lg"
					className="aria-disabled:opacity-50"
					aria-disabled={retrying}
					onClick={() => void retryMemberLoad()}
				>
					{retrying && <Spinner data-icon="inline-start" aria-hidden />}
					{retrying ? t('retrying') : t('retry')}
				</Button>
			</EntryFrame>
		);
	}

	if (!identity) {
		// Full loads: whatever this tab still holds of the flat goes with them.
		const [state, href] = sessionEnded
			? ([
					'sessionEnded',
					`/login?next=${encodeURIComponent(`${window.location.pathname}${window.location.search}`)}`,
				] as const)
			: (['noAccess', '/login'] as const);
		return (
			<EntryFrame
				mainRef={focusOnMount}
				title={t(`${state}.title`)}
				description={t(`${state}.body`)}
				photo="labyrinth"
				tall
			>
				<a href={href} className={buttonVariants({ size: 'lg' })}>
					{t(`${state}.action`)}
				</a>
			</EntryFrame>
		);
	}

	return (
		<WgContext.Provider
			key={JSON.stringify([identity.authUserId ?? null, identity.memberId])}
			value={value}
		>
			<div className="contents" style={colors}>
				{children}
			</div>
		</WgContext.Provider>
	);
}

/** The page is gone from under the reader, so the focus moves to what replaced it. */
const focusOnMount = (main: HTMLElement | null) => main?.focus();

export function useWg(): WgContextValue {
	const ctx = useContext(WgContext);
	if (!ctx) {
		throw new Error('useWg must be used inside <WgContextProvider> with a chosen identity');
	}
	return ctx;
}
