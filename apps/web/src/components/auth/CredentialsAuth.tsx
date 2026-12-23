'use client';

import { useTranslations } from 'next-intl';
import { type ReactNode, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { FieldSeparator } from '@/components/ui/field';
import type { AuthView, BusyAction } from './auth-form-shared';
import { EmailAuthForm, useEmailAuth } from './EmailAuthForm';
import { EmailCodeForm } from './EmailCodeForm';
import { EmailSignUpForm, useEmailSignUp } from './EmailSignUpForm';
import { PasswordResetRequest } from './PasswordResetRequest';
import { useEmailCode } from './use-email-code';

type CredentialsAuthProps = {
	/** Sign-in offers a mailed code or a password; registration is name and e-mail with a mailed code. */
	mode?: 'sign-in' | 'sign-up';
	next: string;
	onAuthenticated: () => void;
	/** Lets the parent lock sibling controls (Google) while a request runs. */
	onBusyChange?: (busy: boolean) => void;
	/** The page names in its headline what is asked for now. */
	onViewChange: (view: AuthView) => void;
	/** Other providers (Google), the shortest way in; only offered at the start. */
	providers?: ReactNode;
	/**
	 * Way over to the other page: registration on sign-in and the reverse. It stays below the code
	 * of a sign-in, because an address without an account never gets a mail.
	 */
	prompt: ReactNode;
};

export function CredentialsAuth({
	mode = 'sign-in',
	next,
	onAuthenticated,
	onBusyChange,
	onViewChange,
	providers,
	prompt,
}: CredentialsAuthProps) {
	const t = useTranslations('auth');
	const [method, setMethod] = useState<'code' | 'password' | 'reset'>('code');
	const [busy, setBusy] = useState<BusyAction>(null);
	const [resetSentTo, setResetSentTo] = useState<string | null>(null);
	// The forms keep their input while the other one is shown; the address is shared.
	const emailAuth = useEmailAuth({ next, busy, setBusy, onAuthenticated });
	const emailCode = useEmailCode({
		email: emailAuth.email,
		setEmail: emailAuth.setEmail,
		next,
		busy,
		setBusy,
		onAuthenticated,
	});
	const emailSignUp = useEmailSignUp({ next, busy, setBusy, onAuthenticated });
	const signingUp = mode === 'sign-up';
	const codeSent = signingUp
		? emailSignUp.code.sentTo !== null
		: method === 'code' && emailCode.sentTo !== null;
	const view: AuthView = codeSent
		? 'code'
		: method === 'reset'
			? resetSentTo
				? 'reset-sent'
				: 'reset'
			: 'form';

	const isBusy = busy !== null;
	useEffect(() => {
		onBusyChange?.(isBusy);
		return () => onBusyChange?.(false);
	}, [isBusy, onBusyChange]);
	// Before the paint, so the headline never lags behind the form.
	useLayoutEffect(() => {
		onViewChange(view);
		return () => onViewChange('form');
	}, [view, onViewChange]);

	// The form is swapped, so the focus moves into the new one.
	const formRef = useRef<HTMLElement>(null);
	const previousMethod = useRef(method);
	useEffect(() => {
		if (previousMethod.current === method) return;
		previousMethod.current = method;
		const fields = formRef.current?.querySelectorAll('input') ?? [];
		([...fields].find((field) => field.value === '') ?? fields[0])?.focus();
	}, [method]);

	function show(target: typeof method): void {
		setResetSentTo(null);
		setMethod(target);
	}

	return (
		<div aria-busy={isBusy} className="flex flex-col gap-4">
			{view === 'form' && providers && (
				<>
					{providers}
					<FieldSeparator>{t('or')}</FieldSeparator>
				</>
			)}
			<section
				ref={formRef}
				aria-label={t(signingUp ? 'sections.signUp' : `sections.${method}`)}
				className="min-w-0"
			>
				{signingUp ? (
					<EmailSignUpForm auth={emailSignUp} busy={busy} />
				) : method === 'code' ? (
					<EmailCodeForm auth={emailCode} busy={busy} />
				) : method === 'password' ? (
					<EmailAuthForm auth={emailAuth} busy={busy} onForgot={() => show('reset')} />
				) : (
					<PasswordResetRequest
						email={emailAuth.email}
						setEmail={emailAuth.setEmail}
						sentTo={resetSentTo}
						onSent={setResetSentTo}
					/>
				)}
			</section>
			{!signingUp && !codeSent && (
				<Button
					type="button"
					variant="ghost"
					disabled={isBusy}
					className="-my-1"
					onClick={() => show(method === 'code' ? 'password' : 'code')}
				>
					{t(
						method === 'code'
							? 'sections.password'
							: method === 'password'
								? 'sections.code'
								: 'reset.back',
					)}
				</Button>
			)}
			{(view === 'form' || (codeSent && !signingUp)) && prompt}
		</div>
	);
}
