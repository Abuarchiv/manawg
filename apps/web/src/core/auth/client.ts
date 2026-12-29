'use client';

import { CODE_STEP_KEY } from '@/core/auth/auth-intent';
import { getLocalAccount } from '@/core/auth/local-account';
import { anySignal, apiFetch } from '@/core/infra/api-client';
import { retireWebPushEndpoint } from '@/core/notifications/push-subscribe';
import { clearPendingImages } from '@/core/offline/offline-images';
import posthog from '@/shared/lib/analytics';

// The session lives in HttpOnly cookies that only the server reads and writes. Every call below
// goes through /api/auth/*; there is no Supabase client in the browser.

export type SocialProvider = 'google';

export type AuthSessionResult = {
	sessionEstablished: boolean;
	/** The session belongs to an account that has no password yet and chooses one next. */
	passwordPending?: boolean;
};

export type LogoutPushTarget = {
	code: string;
	memberId: string;
};

export type LogoutPushCleanup = 'none' | 'unsubscribed' | 'failed';

/** An auth route failure; `code` is the Supabase error code (e.g. `invalid_credentials`). */
class AuthRequestError extends Error {
	readonly code: string;
	readonly status: number;

	constructor(code: string, status: number) {
		super(code);
		// classifyAuthError reads these three fields.
		this.name = status === 0 || status === 503 ? 'AuthRetryableFetchError' : 'AuthApiError';
		this.code = code;
		this.status = status;
	}
}

/** The ways into an account whose failures are counted, by the step a visitor sees. */
const COUNTED_STEPS: Record<string, string> = {
	'/api/auth/oauth-start': 'google',
	'/api/auth/code-request': 'code_request',
	'/api/auth/code-verify': 'code_verify',
	'/api/auth/sign-in': 'password',
};

async function authRequest<T>(path: string, body?: object, signal?: AbortSignal): Promise<T> {
	const res = await apiFetch<T>(path, {
		...(body === undefined ? {} : { method: 'POST', body: JSON.stringify(body) }),
		...(signal ? { signal } : {}),
	});
	if (!res.ok) {
		const code = res.status === 0 ? 'network_error' : res.error;
		const step = COUNTED_STEPS[path];
		if (step) posthog.capture('auth_failed', { step, code });
		throw new AuthRequestError(code, res.status);
	}
	return res.data;
}

async function followProviderUrl(
	path: string,
	provider: SocialProvider,
	next: string,
): Promise<void> {
	const { url } = await authRequest<{ url: string }>(path, { provider, next });
	window.location.assign(url);
}

export function startSocialLogin(provider: SocialProvider, next: string): Promise<void> {
	posthog.capture('google_started');
	return followProviderUrl('/api/auth/oauth-start', provider, next);
}

export function linkSocialIdentity(provider: SocialProvider, next: string): Promise<void> {
	return followProviderUrl('/api/auth/identity-link', provider, next);
}

type AccountInfo = {
	email: string | null;
	hasPassword: boolean;
	hasGoogle: boolean;
	name: string | null;
};

const readAccount = () => authRequest<AccountInfo>('/api/auth/identities');

/** Whether the signed-in account already has this provider attached (linking it again fails). */
export async function hasLinkedIdentity(provider: SocialProvider): Promise<boolean> {
	const account = await readAccount();
	return provider === 'google' && account.hasGoogle;
}

/**
 * Funnel step of a finished sign-in; an answer without a session (failed or pending) is none.
 * `firstSession` marks the account's first session: a sign-up that needs no mail confirmation, or
 * a code that confirms an account which still has to choose its password.
 */
function trackSession(result: AuthSessionResult, firstSession = false): AuthSessionResult {
	if (!result.sessionEstablished) return result;
	if (firstSession || result.passwordPending) posthog.capture('signup_confirmed');
	else posthog.capture('login_completed');
	return result;
}

export async function signInWithEmailPassword(
	email: string,
	password: string,
): Promise<AuthSessionResult> {
	return trackSession(await authRequest('/api/auth/sign-in', { email, password }));
}

/** Sends the sign-up confirmation mail again; the response never reveals whether the address exists. */
export async function resendSignupConfirmation(email: string, next: string): Promise<void> {
	await authRequest('/api/auth/resend', { email, next });
}

export async function requestPasswordReset(email: string): Promise<void> {
	await authRequest('/api/auth/password-reset', { email });
}

/** The signed-in account's e-mail and whether it signs in with an e-mail/password identity. */
export async function getEmailAccount(): Promise<{ email: string; hasPassword: boolean } | null> {
	const account = await readAccount().catch(() => null);
	return account?.email ? { email: account.email, hasPassword: account.hasPassword } : null;
}

/** Display name from the account metadata (sign-up form or Google), trimmed to the member limit. */
export async function getAccountName(): Promise<string | null> {
	return (await readAccount().catch(() => null))?.name ?? null;
}

/** Asks for an e-mail change; the address only changes once the link in the mail is opened. */
export async function requestEmailChange(email: string, next: string): Promise<void> {
	await authRequest('/api/auth/email', { email, next });
}

export async function updatePassword(password: string): Promise<void> {
	await authRequest('/api/auth/password', { password });
}

/**
 * Mails a one-time code. Without a `name` only an existing account gets one (unknown addresses are
 * not created); with a `name` the code registers a new account, or signs in an existing one.
 */
export async function requestEmailCode(
	email: string,
	name?: string,
	isResend = false,
): Promise<void> {
	await authRequest('/api/auth/code-request', name === undefined ? { email } : { email, name });
	if (name !== undefined && !isResend) posthog.capture('signup_submitted');
}

/**
 * The `name` of a registration lets the owner of the address replace one a stranger stored first.
 * `invited` marks a sign-in on the way to an invitation: no mail about setting up a WG then.
 */
export async function verifyEmailCode(
	email: string,
	token: string,
	{ name, invited }: { name?: string | undefined; invited: boolean },
): Promise<AuthSessionResult> {
	const result = await authRequest<AuthSessionResult>('/api/auth/code-verify', {
		email,
		token,
		...(name ? { name } : {}),
		...(invited ? { invited } : {}),
	});
	return trackSession(result, name !== undefined);
}

async function removeCurrentBrowserPushSubscription(
	targets: readonly LogoutPushTarget[],
	isCurrent: () => boolean,
): Promise<LogoutPushCleanup> {
	if (!isCurrent() || typeof navigator === 'undefined' || !('serviceWorker' in navigator))
		return 'none';

	let registration: ServiceWorkerRegistration | undefined;
	try {
		registration = await navigator.serviceWorker.getRegistration();
	} catch {
		console.warn('[auth] browser push subscription could not be inspected during logout');
		return 'failed';
	}
	if (!isCurrent()) return 'none';
	if (!registration) return 'none';
	if (!registration.pushManager) return 'none';

	let subscription: PushSubscription | null;
	try {
		subscription = await registration.pushManager.getSubscription();
	} catch {
		console.warn('[auth] browser push subscription could not be inspected during logout');
		return 'failed';
	}
	if (!isCurrent()) return 'none';
	if (!subscription) return 'none';

	const uniqueTargets = [
		...new Map(targets.map((target) => [`${target.code}:${target.memberId}`, target])).values(),
	];
	const serverCleanup = Promise.allSettled(
		uniqueTargets.map((target) =>
			retireWebPushEndpoint(target.code, target.memberId, subscription.endpoint),
		),
	);
	let locallyUnsubscribed = false;
	let unsubscribeTimeout: ReturnType<typeof setTimeout> | undefined;
	try {
		locallyUnsubscribed = await Promise.race([
			subscription.unsubscribe().catch(() => false),
			new Promise<false>((resolve) => {
				unsubscribeTimeout = setTimeout(() => resolve(false), 3_000);
			}),
		]);
	} catch {
		locallyUnsubscribed = false;
	} finally {
		if (unsubscribeTimeout) clearTimeout(unsubscribeTimeout);
	}
	const serverResults = await serverCleanup;
	const serverCleanupSucceeded =
		uniqueTargets.length > 0 && serverResults.every((result) => result.status === 'fulfilled');
	if (!locallyUnsubscribed) {
		console.warn('[auth] browser push subscription could not be retired during logout');
		return 'failed';
	}
	if (!serverCleanupSucceeded && uniqueTargets.length > 0) {
		console.warn('[auth] browser push endpoint cleanup request failed during logout');
	}
	return 'unsubscribed';
}

/**
 * Remove everything this browser stored for the signed-out account: identities,
 * drafts, offline queue, pending images, shell caches. Theme stays (device preference).
 */
export async function clearLocalAccountData(
	expectedAccount = getLocalAccount(),
	signal?: AbortSignal,
): Promise<boolean> {
	const isCurrent = () => !signal?.aborted && getLocalAccount() === expectedAccount;
	if (!isCurrent()) return false;
	try {
		for (const key of Object.keys(localStorage)) {
			if (!isCurrent()) return false;
			if (key !== 'manawg_account' && (key.startsWith('manawg:') || key.startsWith('manawg_')))
				localStorage.removeItem(key);
		}
		// Signed in another way after asking for a code: the address must not outlive the account here.
		sessionStorage.removeItem(CODE_STEP_KEY);
	} catch {
		// Blocked storage has nothing to leak.
	}
	if (!isCurrent()) return false;
	if (typeof indexedDB !== 'undefined' && !(await clearPendingImages(expectedAccount, signal)))
		return false;
	if (!isCurrent()) return false;

	if (typeof caches !== 'undefined') {
		let keys: string[] = [];
		try {
			keys = await caches.keys();
		} catch {
			// Cache cleanup must not block the logout.
		}
		if (!isCurrent()) return false;
		const deletions: Promise<boolean>[] = [];
		for (const key of keys) {
			if (!key.startsWith('manawg-app-')) continue;
			if (!isCurrent()) return false;
			try {
				deletions.push(caches.delete(key));
			} catch {
				// Cache cleanup must not block the logout.
			}
		}
		await Promise.allSettled(deletions);
		if (!isCurrent()) return false;
	}
	if (!isCurrent()) return false;
	if (typeof navigator !== 'undefined' && 'clearAppBadge' in navigator) {
		try {
			await navigator.clearAppBadge();
		} catch {
			// Badge cleanup must not block the logout.
		}
	}
	if (!isCurrent()) return false;
	// The wipe took the offline page with it; the worker fetches it again.
	if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
		navigator.serviceWorker.controller?.postMessage('refresh-shell');
	}
	if (!isCurrent()) return false;
	try {
		localStorage.removeItem('manawg_account');
	} catch {
		// Blocked storage has nothing to leak.
	}
	return true;
}
const LOGOUT_SYNC_TIMEOUT_MS = 5_000;

/**
 * Sends what the offline queue still holds before the wipe takes it. Syncing is best effort, but
 * counting is not: when the queue cannot be read the logout fails instead of wiping it unasked.
 */
async function flushOfflineQueueBeforeLogout(): Promise<number> {
	const { readOfflineQueue, syncOfflineActions, countOfflineActions } = await import(
		'@/core/offline/offline-client'
	);
	const pairs = new Map(
		readOfflineQueue().map((a) => [`${a.shareCode}:${a.memberId}`, a] as const),
	);
	if (pairs.size > 0) {
		const abort = new AbortController();
		const timeout = setTimeout(() => abort.abort(), LOGOUT_SYNC_TIMEOUT_MS);
		try {
			await Promise.race([
				Promise.allSettled(
					[...pairs.values()].map((a) =>
						syncOfflineActions(a.shareCode, {
							force: true,
							memberId: a.memberId,
							signal: abort.signal,
						}),
					),
				),
				new Promise((resolve) => abort.signal.addEventListener('abort', resolve)),
			]);
		} finally {
			clearTimeout(timeout);
		}
	}
	return countOfflineActions();
}

/**
 * `confirmDiscard` is asked when actions are still queued after a sync attempt, since the wipe
 * below deletes them; answering false keeps the session and resolves with `cancelled`.
 */
export async function signOutSocialAccount(
	pushTargets: readonly LogoutPushTarget[] = [],
	options: {
		confirmDiscard?: (count: number) => Promise<boolean>;
		everywhere?: boolean;
		signal?: AbortSignal;
	} = {},
): Promise<{ pushCleanup: LogoutPushCleanup; cancelled?: true }> {
	const account = getLocalAccount();
	const accountController = new AbortController();
	const signal = options.signal
		? anySignal([accountController.signal, options.signal])
		: accountController.signal;
	const isCurrent = () => !signal.aborted && getLocalAccount() === account;
	const storageWindow = typeof window === 'undefined' ? null : window;
	const onStorage = () => {
		if (getLocalAccount() !== account) accountController.abort();
	};
	storageWindow?.addEventListener('storage', onStorage);
	try {
		if (!isCurrent()) return { pushCleanup: 'none', cancelled: true };
		if (options.confirmDiscard) {
			const unsent = await flushOfflineQueueBeforeLogout();
			if (!isCurrent()) return { pushCleanup: 'none', cancelled: true };
			if (unsent > 0 && !(await options.confirmDiscard(unsent))) {
				return { pushCleanup: 'none', cancelled: true };
			}
			if (!isCurrent()) return { pushCleanup: 'none', cancelled: true };
		}
		if (!isCurrent()) return { pushCleanup: 'none', cancelled: true };
		const pushCleanup = await removeCurrentBrowserPushSubscription(pushTargets, isCurrent).catch(
			() => 'failed' as const,
		);
		if (!isCurrent()) return { pushCleanup: 'none', cancelled: true };
		try {
			await authRequest(
				'/api/auth/sign-out',
				options.everywhere ? { everywhere: true } : {},
				signal,
			);
		} catch (error) {
			if (!isCurrent()) return { pushCleanup: 'none', cancelled: true };
			throw error;
		}
		if (!isCurrent()) return { pushCleanup: 'none', cancelled: true };
		if (!(await clearLocalAccountData(account, signal)))
			return { pushCleanup: 'none', cancelled: true };
		const currentAccount = getLocalAccount();
		if (signal.aborted || (currentAccount !== null && currentAccount !== account))
			return { pushCleanup: 'none', cancelled: true };
		return { pushCleanup };
	} finally {
		storageWindow?.removeEventListener('storage', onStorage);
	}
}
