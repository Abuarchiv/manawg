import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { unwrapSignInNext } from '@/core/auth/auth-intent';
import { classifyAuthError } from '@/core/auth/password-errors';
import { choosePasswordHref } from '@/core/auth/password-pending';
import { extractInviteToken } from '@/core/utils/invite-token';
import {
	type AuthFormProps,
	isValidEmail,
	normalizeEmail,
	useResendCooldown,
} from './auth-form-shared';

/** Length of the one-time code in the sign-in mail (Supabase project setting). */
export const EMAIL_CODE_LENGTH = 8;
/** Seconds before the sign-in code can be requested again. */
const RESEND_COOLDOWN_SECONDS = 30;

/** The code step of this tab, so that a phone reloading the page on the way back from the mail app keeps it. */
const CODE_STEP_KEY = 'manawg:code-step';
/** How long a mailed code works (Supabase project setting). */
const CODE_VALID_MS = 60 * 60 * 1000;

interface CodeStep {
	email: string;
	/** Only a registration has a name; it tells the two forms apart. */
	name?: string | undefined;
	sentAt: number;
}

function readCodeStep(): CodeStep | null {
	try {
		const step = JSON.parse(sessionStorage.getItem(CODE_STEP_KEY) ?? 'null') as CodeStep | null;
		return step && Date.now() - step.sentAt < CODE_VALID_MS ? step : null;
	} catch {
		return null;
	}
}

function storeCodeStep(step: CodeStep | null): void {
	try {
		if (step) sessionStorage.setItem(CODE_STEP_KEY, JSON.stringify(step));
		else sessionStorage.removeItem(CODE_STEP_KEY);
	} catch {
		// Without storage a reload starts over.
	}
}

export type CodeError =
	| 'name'
	| 'invalid-email'
	| 'invalid-code'
	| 'wrong-code'
	| 'rate-limit'
	| 'network'
	| 'mail'
	| 'generic'
	| null;

/**
 * Sign-in with a one-time code mailed to an existing account. With a `signUpName` the code
 * registers a new account instead (an address that already has one is signed in).
 */
export function useEmailCode({
	email,
	setEmail,
	next,
	busy,
	setBusy,
	onAuthenticated,
	signUpName,
	setSignUpName,
}: AuthFormProps & {
	email: string;
	setEmail: (value: string) => void;
	next: string;
	signUpName?: string;
	setSignUpName?: (value: string) => void;
}) {
	const router = useRouter();
	const [code, setCode] = useState('');
	const [error, setError] = useState<CodeError>(null);
	// Counts failed field checks, so a repeated failure with the same error still refocuses the field.
	const [invalidAttempt, setInvalidAttempt] = useState(0);
	// The address the code went to; set means the code step is shown.
	const [sentTo, setSentTo] = useState<string | null>(null);
	const [cooldown, setCooldown] = useResendCooldown();
	const [resendNotice, setResendNotice] = useState(false);

	// biome-ignore lint/correctness/useExhaustiveDependencies: restores the step once, on load.
	useEffect(() => {
		const step = readCodeStep();
		if (!step || (step.name === undefined) !== (signUpName === undefined)) return;
		setEmail(step.email);
		if (step.name !== undefined) setSignUpName?.(step.name);
		setSentTo(step.email);
		const elapsed = Math.floor((Date.now() - step.sentAt) / 1000);
		setCooldown(Math.max(0, RESEND_COOLDOWN_SECONDS - elapsed));
	}, []);

	function failureOf(caught: unknown, fallback: 'generic' | 'wrong-code'): CodeError {
		const failure = classifyAuthError(caught);
		if (failure === 'rate-limit' || failure === 'network') return failure;
		// A server fault says nothing about the code, so it must not read as a wrong one.
		const status =
			caught !== null && typeof caught === 'object' ? Reflect.get(caught, 'status') : 0;
		if (typeof status === 'number' && status >= 500) return 'generic';
		return fallback;
	}

	async function send(address: string, isResend: boolean): Promise<void> {
		setBusy('code-request');
		try {
			const { requestEmailCode } = await import('@/core/auth/client');
			await requestEmailCode(address, signUpName?.trim(), isResend);
			setSentTo(address);
			storeCodeStep({ email: address, name: signUpName?.trim(), sentAt: Date.now() });
			setCode('');
			setCooldown(RESEND_COOLDOWN_SECONDS);
			setResendNotice(isResend);
		} catch (caught) {
			// Anything but rate limit and network means the mail was not sent.
			const failure = failureOf(caught, 'generic');
			setError(failure === 'generic' ? 'mail' : failure);
		} finally {
			setBusy(null);
		}
	}

	async function requestCode(): Promise<void> {
		if (busy) return;
		setError(null);
		if (signUpName !== undefined && signUpName.trim().length === 0) {
			setError('name');
			setInvalidAttempt((attempt) => attempt + 1);
			return;
		}
		const address = normalizeEmail(email);
		if (!isValidEmail(address)) {
			setError('invalid-email');
			setInvalidAttempt((attempt) => attempt + 1);
			return;
		}
		await send(address, false);
	}

	async function resend(): Promise<void> {
		if (busy || !sentTo || cooldown > 0) return;
		setError(null);
		await send(sentTo, true);
	}

	/** Takes what was typed, pasted or filled in from the mail; the last digit sends the code. */
	function enterCode(digits: string): void {
		setCode(digits);
		setError(null);
		if (digits.length === EMAIL_CODE_LENGTH) void verify(digits);
	}

	async function verify(token = code): Promise<void> {
		if (busy || !sentTo) return;
		setError(null);
		setResendNotice(false);
		if (token.length !== EMAIL_CODE_LENGTH) {
			setError('invalid-code');
			setInvalidAttempt((attempt) => attempt + 1);
			return;
		}
		setBusy('code-verify');
		try {
			const { verifyEmailCode } = await import('@/core/auth/client');
			const result = await verifyEmailCode(sentTo, token, {
				name: signUpName?.trim(),
				invited: extractInviteToken(unwrapSignInNext(next)) !== '',
			});
			if (result.sessionEstablished) {
				storeCodeStep(null);
				if (result.passwordPending) router.replace(choosePasswordHref(next));
				else onAuthenticated();
				return;
			}
			setError('generic');
		} catch (caught) {
			const failure = failureOf(caught, 'wrong-code');
			setError(failure);
			// A wrong code is typed anew; after any other fault the same one can be sent again.
			if (failure === 'wrong-code') setCode('');
		} finally {
			setBusy(null);
		}
	}

	function changeAddress(): void {
		setError(null);
		setResendNotice(false);
		setSentTo(null);
		storeCodeStep(null);
		setCode('');
		setCooldown(0);
	}

	return {
		email,
		setEmail,
		code,
		enterCode,
		error,
		invalidAttempt,
		sentTo,
		cooldown,
		resendNotice,
		requestCode,
		resend,
		verify,
		changeAddress,
	};
}
