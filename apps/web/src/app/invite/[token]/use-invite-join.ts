'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { useInvitePreview } from '@/components/entry/use-invite-preview';
import { hasSessionCookie } from '@/core/auth/session-hint';
import {
	type PendingIdempotentRequest,
	resolveIdempotencyKey,
	shouldReleaseIdempotencyKey,
} from '@/core/http/idempotency-key';
import { anySignal, REQUEST_TIMEOUT_MS, readApiErrorCode } from '@/core/infra/api-client';
import { INVITE_EXPIRED_MESSAGE, joinErrorMessage } from '@/core/infra/join-flow';
import { type InvitePreview, isInviteToken } from '@/core/utils/invite-token';
import { useMessage } from '@/shared/i18n/message';
import posthog from '@/shared/lib/analytics';

export type InvitePhase =
	| { kind: 'loading' }
	| { kind: 'signed-out' }
	| { kind: 'ready'; wgName: string; code: string }
	| { kind: 'dead'; reason: 'invalid' | 'expired' | 'unavailable' }
	| { kind: 'error' };

/** The WG a 409 lookup answer points at (the account is already a member), or ''. */
async function readShareCode(res: Response): Promise<string> {
	try {
		const body = (await res.json()) as { shareCode?: unknown };
		return typeof body.shareCode === 'string' ? body.shareCode : '';
	} catch {
		return '';
	}
}

/**
 * Reports a failed join with its error code only: no name, token or WG. The code is
 * the API's own (`name_taken`, `invite_expired`, ...); the analytics filter drops anything else.
 */
function reportJoinFailure(code: string): void {
	posthog.capture('invite_join_failed', { code });
}

/**
 * Set when a guest taps "join" before signing up, so the way back ends in the WG without a second
 * tap. It lives in this tab only and never in the URL: a prepared link must not add anyone to a WG.
 */
const JOIN_INTENT_KEY = 'manawg:join-intent';
/** As long as the e-mail code works; later, whoever signs in in this tab taps for themselves. */
const JOIN_INTENT_TTL_MS = 60 * 60 * 1000;

function rememberJoinIntent(token: string): void {
	try {
		sessionStorage.setItem(JOIN_INTENT_KEY, `${token} ${Date.now()}`);
	} catch {
		// Without storage the invitation simply asks for the tap again.
	}
}

function consumeJoinIntent(token: string): boolean {
	try {
		const [intent, at] = sessionStorage.getItem(JOIN_INTENT_KEY)?.split(' ') ?? [];
		// A value without a time gives NaN here and counts as expired.
		const intended = intent === token && Date.now() - Number(at) < JOIN_INTENT_TTL_MS;
		sessionStorage.removeItem(JOIN_INTENT_KEY);
		return intended;
	} catch {
		return false;
	}
}

/**
 * Messengers fetching a link for its preview card: WhatsApp, Telegram, Slack and iMessage, which
 * names itself after the Facebook and Twitter crawlers. In-app browsers are people: they start
 * with `Mozilla/` and carry other tokens (`Telegram-Android`, `FBAN`).
 */
const LINK_PREVIEW_BOT = /^WhatsApp\/|TelegramBot|Slackbot|facebookexternalhit|Facebot|Twitterbot/i;

/** Moves focus to the name field so a screen reader lands on the marked field and its error. */
function focusNameField(): void {
	document.getElementById('join-name')?.focus();
}

/** Looks the invitation up for the signed-in account, then joins the WG with the typed name. */
export function useInviteJoin(token: string, guest: InvitePreview | null = null) {
	const router = useRouter();
	const render = useMessage();
	const [phase, setPhase] = useState<InvitePhase>({ kind: guest ? 'signed-out' : 'loading' });
	const [retryNonce, setRetryNonce] = useState(0);
	const [name, setName] = useState('');
	const [error, setError] = useState<string | null>(null);
	const [nameInvalid, setNameInvalid] = useState(false);
	const [busy, setBusy] = useState(false);
	const busyRef = useRef(false);
	const requestRef = useRef<PendingIdempotentRequest | null>(null);
	// The name a name error was shown for; the error stays until the name changes.
	const invalidNameRef = useRef<string | null>(null);

	// The prefilled account name can arrive after an early submit; the "name missing" error must not outlive it.
	useEffect(() => {
		if (nameInvalid && name.trim() && name !== invalidNameRef.current) {
			setNameInvalid(false);
			setError(null);
		}
	}, [name, nameInvalid]);

	// The guest who tapped "join" is back from the sign-up. Read before the effects below use it.
	const returningRef = useRef(false);
	useEffect(() => {
		returningRef.current ||= consumeJoinIntent(token);
	}, [token]);

	// Once per page load, as soon as a person sees the invitation or that it failed (a dead link
	// counts as opened): never for the loading state, a page still in the background or a preview
	// bot, and not again when the lookup is retried or the guest comes back from the sign-up.
	const openedRef = useRef(false);
	useEffect(() => {
		if (phase.kind === 'loading' || LINK_PREVIEW_BOT.test(navigator.userAgent)) return;
		const reportOpened = () => {
			if (openedRef.current || returningRef.current || document.visibilityState !== 'visible')
				return;
			openedRef.current = true;
			posthog.capture('invite_opened');
		};
		reportOpened();
		document.addEventListener('visibilitychange', reportOpened);
		return () => document.removeEventListener('visibilitychange', reportOpened);
	}, [phase.kind]);

	// The first tap on a join button, signed in or not. Once per page load like `invite_opened`, so a
	// second try after an error does not skew how many opens lead to a tap.
	const clickedRef = useRef(false);
	function reportJoinClick(): void {
		if (clickedRef.current) return;
		clickedRef.current = true;
		posthog.capture('invite_join_clicked');
	}

	/** The tap of a visitor without a session: the sign-up comes first, the join follows by itself. */
	function joinAsGuest(): void {
		reportJoinClick();
		rememberJoinIntent(token);
	}

	/** Finishes the join tapped before the sign-up. Without a usable name the form asks for one. */
	function joinOnReturn(): void {
		if (!returningRef.current || !name.trim()) return;
		void submit();
	}

	// biome-ignore lint/correctness/useExhaustiveDependencies: `retryNonce` re-runs the lookup after a transient error.
	useEffect(() => {
		if (!isInviteToken(token)) {
			setPhase({ kind: 'dead', reason: 'invalid' });
			return;
		}
		if (!hasSessionCookie()) {
			setPhase({ kind: 'signed-out' });
			return;
		}
		const controller = new AbortController();
		setPhase({ kind: 'loading' });
		fetch(`/api/wg/invites/${encodeURIComponent(token)}`, {
			cache: 'no-store',
			signal: anySignal([controller.signal, AbortSignal.timeout(REQUEST_TIMEOUT_MS)]),
		})
			.then(async (res) => {
				if (res.status === 401) return setPhase({ kind: 'signed-out' });
				if (res.status === 409) {
					const shareCode = await readShareCode(res);
					if (shareCode) return router.replace(`/wg/${encodeURIComponent(shareCode)}`);
				}
				if (res.status === 404) return setPhase({ kind: 'dead', reason: 'invalid' });
				if (res.status === 410) return setPhase({ kind: 'dead', reason: 'expired' });
				if (!res.ok) return setPhase({ kind: 'error' });
				const data = (await res.json()) as { wg: { name: string; shareCode: string } };
				setPhase({ kind: 'ready', wgName: data.wg.name, code: data.wg.shareCode });
			})
			.catch((err: unknown) => {
				if (err instanceof DOMException && err.name === 'AbortError' && controller.signal.aborted)
					return;
				setPhase({ kind: 'error' });
			});
		return () => controller.abort();
	}, [token, retryNonce, router]);

	// A link that cannot be used ends a visit without an account here instead of after the sign-up;
	// for an account the lookup above decides.
	const signedOut = phase.kind === 'signed-out';
	const preview = useInvitePreview(
		signedOut || phase.kind === 'ready' ? token : null,
		() => {
			if (signedOut) setPhase({ kind: 'dead', reason: 'unavailable' });
		},
		guest,
	);

	async function join(): Promise<void> {
		if (busyRef.current || phase.kind !== 'ready') return;
		reportJoinClick();
		await submit();
	}

	async function submit(): Promise<void> {
		if (busyRef.current || phase.kind !== 'ready') return;
		const trimmed = name.trim();
		if (trimmed.length === 0) {
			invalidNameRef.current = name;
			setNameInvalid(true);
			setError(render({ key: 'entry.errors.displayNameMissing' }));
			focusNameField();
			return;
		}
		busyRef.current = true;
		setBusy(true);
		setError(null);
		setNameInvalid(false);
		// A retry of the same request keeps its key, so a lost response cannot join twice.
		const fingerprint = JSON.stringify({ token, name: trimmed });
		const key = resolveIdempotencyKey(requestRef.current, fingerprint);
		if (!key) {
			setError(render({ key: 'entry.errors.joinKeyUnavailable' }));
			busyRef.current = false;
			setBusy(false);
			return;
		}
		requestRef.current = { fingerprint, key };
		let leaving = false;
		const target = `/wg/${encodeURIComponent(phase.code)}`;
		try {
			const res = await fetch(`/api/wg/${encodeURIComponent(phase.code)}/members`, {
				method: 'POST',
				headers: { 'content-type': 'application/json', 'Idempotency-Key': key },
				body: JSON.stringify({ name: trimmed, inviteToken: token }),
				signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
			});
			if (res.status === 401) return setPhase({ kind: 'signed-out' });
			if (!res.ok) {
				const apiError = await readApiErrorCode(res);
				if (shouldReleaseIdempotencyKey(res.status, apiError)) requestRef.current = null;
				if (res.status === 409 && apiError === 'already_joined') return router.push(target);
				if (apiError === 'invite_expired' || apiError === 'invite_required') {
					// Expiry found on submit is a rejected join; a dead link merely opened is not.
					reportJoinFailure(apiError);
					return setPhase({ kind: 'dead', reason: 'expired' });
				}
				const nameProblem =
					apiError === 'name_invalid' || (res.status === 409 && apiError === 'name_taken');
				if (nameProblem) invalidNameRef.current = name;
				reportJoinFailure(apiError || `http_${res.status}`);
				setNameInvalid(nameProblem);
				setError(render(joinErrorMessage(res.status, apiError)));
				if (nameProblem) focusNameField();
				return;
			}
			requestRef.current = null;
			leaving = true;
			posthog.capture('wg_joined');
			router.push(target);
		} catch {
			reportJoinFailure('network_error');
			setError(render(joinErrorMessage(0, '')));
		} finally {
			// Once joined, the button stays busy until the WG is on screen.
			if (!leaving) {
				busyRef.current = false;
				setBusy(false);
			}
		}
	}

	return {
		phase,
		preview,
		name,
		setName,
		error,
		nameInvalid,
		busy,
		join,
		joinAsGuest,
		joinOnReturn,
		retry: () => setRetryNonce((n) => n + 1),
		deadMessage: render(
			phase.kind === 'dead' && phase.reason === 'invalid'
				? { key: 'entry.errors.inviteInvalid' }
				: phase.kind === 'dead' && phase.reason === 'unavailable'
					? { key: 'entry.errors.inviteUnavailable' }
					: INVITE_EXPIRED_MESSAGE,
		),
	};
}
