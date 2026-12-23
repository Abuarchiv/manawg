import { useEffect, useState } from 'react';
import { hasSessionCookie } from '@/core/auth/session-hint';
import { type AccountWg, fetchAccountWgs } from '@/core/infra/account-wgs';

export type MembershipState =
	| 'loading'
	| 'signed-out'
	| 'authenticated-empty'
	| 'member-list'
	| 'error';

/** Who is looking at a public page: a guest, or an account and its flats. */
export function useMemberships() {
	const [memberships, setMemberships] = useState<AccountWg[]>([]);
	const [state, setState] = useState<MembershipState>('loading');
	const [retryNonce, setRetryNonce] = useState(0);
	// Keeps the retry button mounted (and focused) while the lookup reruns.
	const [retried, setRetried] = useState(false);
	// Client-only: set once a session cookie exists, so guests never see a skeleton flash.
	const [sessionPending, setSessionPending] = useState(false);

	useEffect(() => {
		if (state !== 'loading') setRetried(false);
	}, [state]);

	// biome-ignore lint/correctness/useExhaustiveDependencies: retryNonce deliberately reruns the lookup without affecting its request shape.
	useEffect(() => {
		const controller = new AbortController();
		if (!hasSessionCookie()) {
			setMemberships([]);
			setState('signed-out');
			return;
		}
		setSessionPending(true);
		setState('loading');
		fetchAccountWgs(controller.signal).then((result) => {
			if (controller.signal.aborted) return;
			if (!result.ok) {
				if (result.status === 401) {
					setMemberships([]);
					setState('signed-out');
				} else {
					setState('error');
				}
				return;
			}
			setMemberships(result.wgs);
			setState(result.wgs.length === 0 ? 'authenticated-empty' : 'member-list');
		});
		return () => controller.abort();
	}, [retryNonce]);

	return {
		memberships,
		state,
		retried,
		checkingSession: sessionPending && state === 'loading',
		guest: state === 'signed-out' || (state === 'loading' && !sessionPending),
		retry: () => {
			setRetried(true);
			setRetryNonce((value) => value + 1);
		},
		signedOut: () => {
			setMemberships([]);
			setState('signed-out');
		},
	};
}
