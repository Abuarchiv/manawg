'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { isAuthPagePath } from '@/core/auth/auth-intent';
import { safeNextPath, withHash } from '@/core/auth/next-path';
import { hasSessionCookie } from '@/core/auth/session-hint';
import { subscribeVisibility } from '@/core/hooks/use-online-status';
import { type AccountWg, fetchAccountWgs } from '@/core/infra/account-wgs';
import { invitePath } from '@/core/utils/invite-token';
import {
	consumeJustSignedIn,
	getLoginIntentFromSearch,
	getWgCodeFromPath,
	markJustSignedIn,
	type StartStep,
} from './start-flow';

export type AuthState = 'loading' | 'signed-out' | 'authenticated' | 'error';

/** Where a signed-in visitor goes: a path, the picker, or nowhere (this page has its own step or message). */
function onwardFrom(search: string, accountWgs: readonly AccountWg[]): string {
	const intent = getLoginIntentFromSearch(search);
	// The invitation page asks for the name; it also sends existing members on to their WG.
	if (intent.inviteToken) return invitePath(intent.inviteToken);
	if (intent.create) return 'stay';
	const params = new URLSearchParams(search);
	// A failed callback stays on this page so its message is seen, not skipped by the redirect.
	if (params.get('error') === 'auth_callback') return 'stay';
	const next = safeNextPath(params.get('next'));
	if (next === '/' || isAuthPagePath(next)) return 'picker';
	const nextWgCode = getWgCodeFromPath(next);
	if (nextWgCode && !accountWgs.some((accountWg) => accountWg.code === nextWgCode)) return 'stay';
	return next;
}

/**
 * Sign-in state and the account's WGs from /api/wg/mine, plus the redirect
 * to `next` (or the only WG) once the account is known.
 */
export function useAccountWgs({
	interactive,
	step,
	clearError,
	expectSession,
}: {
	interactive: boolean;
	step: StartStep;
	clearError: () => void;
	/** What the server saw of the session cookie, so the first paint already shows the right page. */
	expectSession: boolean;
}) {
	const router = useRouter();
	const searchParams = useSearchParams();
	const [accountWgs, setAccountWgs] = useState<AccountWg[]>([]);
	const [authState, setAuthState] = useState<AuthState>(expectSession ? 'loading' : 'signed-out');
	const [authRetryNonce, setAuthRetryNonce] = useState(0);
	// A failed-callback notice stays on load; it is dropped only once the visitor signs in here.
	const [signedInHere, setSignedInHere] = useState(false);
	// A session cookie exists, so the check is for someone already signed in.
	const [sessionHint, setSessionHint] = useState(expectSession);

	useEffect(() => {
		if (!interactive) return;
		let cancelled = false;
		const loadAccountWgs = async () => {
			if (authRetryNonce > 0) clearError();
			if (!hasSessionCookie()) {
				setAccountWgs([]);
				setAuthState('signed-out');
				return;
			}
			setSessionHint(true);
			setAuthState('loading');
			const res = await fetchAccountWgs();
			if (cancelled) return;
			if (res.ok) {
				setAccountWgs(res.wgs);
				setAuthState('authenticated');
				return;
			}
			if (res.status === 401) setAccountWgs([]);
			setAuthState(res.status === 401 ? 'signed-out' : 'error');
		};
		void loadAccountWgs();
		return () => {
			cancelled = true;
		};
	}, [authRetryNonce, clearError, interactive]);

	// Another tab signed in or out of this browser's one account: re-check when this tab returns.
	useEffect(() => {
		if (!interactive) return;
		return subscribeVisibility((visible) => {
			if (!visible) return;
			if (authState === 'loading' || authState === 'error') return;
			if (hasSessionCookie() !== (authState === 'authenticated')) setAuthRetryNonce((n) => n + 1);
		});
	}, [authState, interactive]);

	const onward =
		authState === 'authenticated' ? onwardFrom(searchParams.toString(), accountWgs) : 'stay';
	const callbackFailed = searchParams.get('error') === 'auth_callback';
	useEffect(() => {
		// While the error of a used link is up, the way on is not decided yet.
		if (authState !== 'authenticated' || callbackFailed) return;
		// Used up even when the way leads to an invitation or a page of the flat; otherwise
		// "add another flat" would bounce back to the only one later on.
		const justSignedIn = consumeJustSignedIn();
		if (onward === 'stay') return;
		if (onward !== 'picker') {
			router.replace(withHash(onward, window.location.hash));
			return;
		}
		// One WG: skip the picker, like the public start page does.
		const [onlyWg] = accountWgs;
		if (justSignedIn && accountWgs.length === 1 && onlyWg && step === 'choose') {
			router.replace(`/wg/${encodeURIComponent(onlyWg.code)}`);
		}
	}, [accountWgs, authState, callbackFailed, onward, router, step]);
	// On the way to another page the check stays on screen, not a picker nobody asked for.
	const leaving = onward !== 'stay' && onward !== 'picker';

	function retryAuth(): void {
		setAuthRetryNonce((value) => value + 1);
	}

	function handleAuthenticated(): void {
		setSignedInHere(true);
		markJustSignedIn();
		setSessionHint(true);
		setAuthState('loading');
		setAuthRetryNonce((value) => value + 1);
	}

	return {
		accountWgs,
		setAccountWgs,
		authState: leaving ? ('loading' as const) : authState,
		checkingSession: leaving || (authState === 'loading' && sessionHint),
		setAuthState,
		retryAuth,
		handleAuthenticated,
		signedInHere,
	};
}
