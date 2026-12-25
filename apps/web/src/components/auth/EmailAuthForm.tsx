'use client';

import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import { EntryField } from '@/components/entry/EntryField';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { FieldGroup } from '@/components/ui/field';
import { Spinner } from '@/components/ui/spinner';
import { type AuthFailure, classifyAuthError } from '@/core/auth/password-errors';
import { isSignInPasswordTooShort, SIGN_IN_PASSWORD_MIN_LENGTH } from '@/core/auth/password-rules';
import type { Message } from '@/shared/i18n/message';
import {
	type AuthFormProps,
	type BusyAction,
	GenericAuthError,
	isValidEmail,
	normalizeEmail,
	useResendCooldown,
} from './auth-form-shared';

/** Seconds before the confirmation mail can be requested again; the server limits stay authoritative. */
const RESEND_COOLDOWN_SECONDS = 60;

const MAIL_FAILED: Message = { key: 'auth.failure.mail' };

/** E-mail and password: sign in, or resend a confirmation mail. */
export function useEmailAuth({
	next,
	busy,
	setBusy,
	onAuthenticated,
}: AuthFormProps & { next: string }) {
	const t = useTranslations('auth.signIn');
	const [email, setEmail] = useState('');
	const [password, setPassword] = useState('');
	const [emailError, setEmailError] = useState<'generic' | 'invalid' | null>(null);
	const [failure, setFailure] = useState<AuthFailure>('other');
	// True when the failed action was sending a mail, so an unclassified failure does not read as a sign-in failure.
	const [mailFailed, setMailFailed] = useState(false);
	// Counts failed field checks, so a repeated failure with the same error still refocuses.
	const [invalidAttempt, setInvalidAttempt] = useState(0);
	// The unconfirmed address behind the last sign-in; the resend action outlives later feedback.
	const [unconfirmedEmail, setUnconfirmedEmail] = useState<string | null>(null);
	const [emailMessage, setEmailMessage] = useState<string | null>(null);
	// Kept across sign-in attempts, so repeating the failed sign-in cannot mail again at once.
	const [resendCooldown, setResendCooldown] = useResendCooldown();

	function resetEmailFeedback(): void {
		setFailure('other');
		setMailFailed(false);
		setEmailError(null);
		setEmailMessage(null);
	}

	async function submitEmail(): Promise<void> {
		if (busy) return;
		resetEmailFeedback();
		const normalizedEmail = normalizeEmail(email);
		if (!isValidEmail(normalizedEmail) || isSignInPasswordTooShort(password)) {
			setEmailError('invalid');
			setInvalidAttempt((attempt) => attempt + 1);
			return;
		}
		setBusy('email-sign-in');
		try {
			const { signInWithEmailPassword } = await import('@/core/auth/client');
			const result = await signInWithEmailPassword(normalizedEmail, password);
			if (result.sessionEstablished) {
				onAuthenticated();
			} else {
				setEmailMessage(t('incomplete'));
			}
		} catch (error) {
			const classified = classifyAuthError(error);
			setFailure(classified);
			setUnconfirmedEmail(classified === 'unconfirmed' ? normalizedEmail : null);
			setEmailError('generic');
		} finally {
			setBusy(null);
		}
	}

	async function resendConfirmation(): Promise<void> {
		if (busy || resendCooldown > 0) return;
		const normalizedEmail = normalizeEmail(email);
		resetEmailFeedback();
		setBusy('email-resend');
		try {
			const { resendSignupConfirmation } = await import('@/core/auth/client');
			await resendSignupConfirmation(normalizedEmail, next);
			setResendCooldown(RESEND_COOLDOWN_SECONDS);
			setEmailMessage(t('confirmationResent'));
		} catch (error) {
			setFailure(classifyAuthError(error));
			setMailFailed(true);
			setEmailError('generic');
		} finally {
			setBusy(null);
		}
	}

	const canResendConfirmation =
		unconfirmedEmail !== null && unconfirmedEmail === normalizeEmail(email);
	const emailFieldInvalid = emailError === 'invalid' && !isValidEmail(email);
	const passwordFieldInvalid = emailError === 'invalid' && isSignInPasswordTooShort(password);

	return {
		email,
		setEmail,
		password,
		setPassword,
		emailError,
		invalidAttempt,
		failure,
		mailFailed,
		emailMessage,
		submitEmail,
		resendConfirmation,
		resendCooldown,
		canResendConfirmation,
		emailFieldInvalid,
		passwordFieldInvalid,
	};
}

export function EmailAuthForm({
	auth,
	busy,
	onForgot,
}: {
	auth: ReturnType<typeof useEmailAuth>;
	busy: BusyAction;
	/** Leads to the request for a link that resets the password. */
	onForgot: () => void;
}) {
	const t = useTranslations('auth');
	const {
		email,
		setEmail,
		password,
		setPassword,
		emailError,
		invalidAttempt,
		failure,
		mailFailed,
		emailMessage,
		submitEmail,
		resendConfirmation,
		resendCooldown,
		canResendConfirmation,
		emailFieldInvalid,
		passwordFieldInvalid,
	} = auth;
	const formRef = useRef<HTMLFormElement>(null);
	// A failed check leaves focus on the submit button; move it to the field that needs fixing.
	useEffect(() => {
		if (invalidAttempt > 0) {
			formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
		}
	}, [invalidAttempt]);
	return (
		<form
			ref={formRef}
			method="post"
			noValidate
			onSubmit={(event) => {
				event.preventDefault();
				void submitEmail();
			}}
			className="flex flex-col gap-4"
		>
			<FieldGroup>
				<EntryField
					id="auth-email"
					label={t('fields.email')}
					name="email"
					type="email"
					value={email}
					onChange={(event) => setEmail(event.target.value)}
					readOnly={busy !== null}
					autoComplete="email"
					enterKeyHint="next"
					inputMode="email"
					required
					error={emailFieldInvalid ? t('validEmail') : null}
				/>
				<EntryField
					id="auth-password"
					label={t('fields.password')}
					name="password"
					type="password"
					value={password}
					onChange={(event) => setPassword(event.target.value)}
					readOnly={busy !== null}
					autoComplete="current-password"
					enterKeyHint="go"
					minLength={SIGN_IN_PASSWORD_MIN_LENGTH}
					required
					error={
						passwordFieldInvalid ? t('signIn.password', { min: SIGN_IN_PASSWORD_MIN_LENGTH }) : null
					}
				/>
				{emailError === 'generic' && (
					<GenericAuthError failure={failure} {...(mailFailed ? { fallback: MAIL_FAILED } : {})} />
				)}
				{emailMessage && (
					<Alert>
						<AlertDescription className="[overflow-wrap:break-word]">
							{emailMessage}
						</AlertDescription>
					</Alert>
				)}
				{canResendConfirmation && (
					<Button
						type="button"
						variant="outline"
						onClick={() => void resendConfirmation()}
						disabled={busy !== null || resendCooldown > 0}
					>
						{busy === 'email-resend' && <Spinner data-icon="inline-start" aria-hidden />}
						{resendCooldown > 0 ? t('resendIn', { seconds: resendCooldown }) : t('signIn.resend')}
					</Button>
				)}
				<Button type="submit" variant="plate" size="lg" disabled={busy !== null}>
					{busy === 'email-sign-in' && <Spinner data-icon="inline-start" aria-hidden />}
					{t('signIn.submit')}
				</Button>
				<Button
					type="button"
					variant="quiet"
					onClick={onForgot}
					disabled={busy !== null}
					className="-my-3"
				>
					{t('signIn.forgot')}
				</Button>
			</FieldGroup>
		</form>
	);
}
