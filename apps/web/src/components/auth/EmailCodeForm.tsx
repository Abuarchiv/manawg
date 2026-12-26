'use client';

import { useTranslations } from 'next-intl';
import { useEffect, useRef } from 'react';
import { ErrorBox } from '@/components/app/ErrorBox';
import { EntryField } from '@/components/entry/EntryField';
import { Button } from '@/components/ui/button';
import { FieldGroup } from '@/components/ui/field';
import { Spinner } from '@/components/ui/spinner';
import { AUTH_FAILURE_MESSAGES } from '@/core/auth/password-errors';
import { type Message, useMessage } from '@/shared/i18n/message';
import { MEMBER_NAME_MAX_LENGTH } from '@/shared/lib/limits';
import type { BusyAction } from './auth-form-shared';
import { CodeField } from './CodeField';
import { type CodeError, EMAIL_CODE_LENGTH, type useEmailCode } from './use-email-code';

const ERROR_MESSAGES: Record<NonNullable<CodeError>, Message> = {
	name: { key: 'auth.signUp.name' },
	'invalid-email': { key: 'auth.validEmail' },
	'invalid-code': { key: 'auth.code.invalid', values: { length: EMAIL_CODE_LENGTH } },
	'wrong-code': { key: 'auth.code.wrong' },
	'rate-limit': { key: 'auth.code.rateLimit' },
	network: AUTH_FAILURE_MESSAGES.network,
	mail: { key: 'auth.failure.mail' },
	generic: { key: 'auth.failure.signIn' },
};

/** The sign-in form; with `signUp` it is the registration form (name field, other texts). */
export function EmailCodeForm({
	auth,
	busy,
	signUp,
}: {
	auth: ReturnType<typeof useEmailCode>;
	busy: BusyAction;
	signUp?: { name: string; setName: (value: string) => void };
}) {
	const t = useTranslations('auth');
	const message = useMessage();
	const {
		email,
		setEmail,
		code,
		enterCode,
		error,
		invalidAttempt,
		sentTo,
		cooldown,
		resendNotice,
	} = auth;
	/** The text of the current error if it is one of these. */
	const errorText = (...errors: CodeError[]) =>
		error && errors.includes(error) ? message(ERROR_MESSAGES[error]) : null;
	const formError = errorText('rate-limit', 'network', 'mail', 'generic');
	const formErrorBox = formError && <ErrorBox id="auth-code-error">{formError}</ErrorBox>;
	const codeRef = useRef<HTMLInputElement>(null);
	const emailRef = useRef<HTMLInputElement>(null);
	const nameRef = useRef<HTMLInputElement>(null);
	const codeStep = sentTo !== null;
	const registering = signUp !== undefined;
	const previousStep = useRef(codeStep);
	// The form swaps between the two steps, so focus follows the visitor to the field that is needed now.
	useEffect(() => {
		if (previousStep.current === codeStep) return;
		previousStep.current = codeStep;
		(codeStep ? codeRef : registering ? nameRef : emailRef).current?.focus();
	}, [codeStep, registering]);
	// A failed request keeps the form; send focus back to the field that needs fixing.
	// biome-ignore lint/correctness/useExhaustiveDependencies: invalidAttempt re-runs this when the same error repeats
	useEffect(() => {
		if (error === 'name') nameRef.current?.focus();
		if (error === 'invalid-email') emailRef.current?.focus();
		if (error === 'invalid-code' || error === 'wrong-code') codeRef.current?.focus();
	}, [error, invalidAttempt]);

	if (!codeStep) {
		return (
			<form
				method="post"
				noValidate
				onSubmit={(event) => {
					event.preventDefault();
					void auth.requestCode();
				}}
				className="flex flex-col gap-4"
			>
				<FieldGroup>
					{signUp && (
						<EntryField
							ref={nameRef}
							id="signup-name"
							label={t('fields.name')}
							name="name"
							type="text"
							value={signUp.name}
							onChange={(event) => signUp.setName(event.target.value)}
							readOnly={busy !== null}
							autoComplete="name"
							enterKeyHint="next"
							maxLength={MEMBER_NAME_MAX_LENGTH}
							required
							error={errorText('name')}
						/>
					)}
					<EntryField
						ref={emailRef}
						id="auth-code-email"
						label={t('fields.email')}
						hint={signUp && t('signUp.codeHint')}
						name="email"
						type="email"
						value={email}
						onChange={(event) => setEmail(event.target.value)}
						readOnly={busy !== null}
						autoComplete="email"
						enterKeyHint="go"
						inputMode="email"
						required
						error={errorText('invalid-email')}
					/>
					{formErrorBox}
					<Button type="submit" variant="plate" size="lg" disabled={busy !== null}>
						{busy === 'code-request' && <Spinner data-icon="inline-start" aria-hidden />}
						{signUp ? t('signUp.submit') : t('code.send')}
					</Button>
				</FieldGroup>
			</form>
		);
	}

	return (
		<form
			method="post"
			noValidate
			onSubmit={(event) => {
				event.preventDefault();
				void auth.verify();
			}}
			className="flex flex-col gap-4"
		>
			<FieldGroup>
				<p role="status" className="text-body text-pretty [overflow-wrap:anywhere]">
					{t(signUp ? 'signUp.sent' : 'code.sent', { email: sentTo })}
				</p>
				<CodeField
					ref={codeRef}
					id="auth-code"
					label={t('fields.code', { length: EMAIL_CODE_LENGTH })}
					hint={t('spamHint')}
					name="code"
					value={code}
					onValueChange={enterCode}
					readOnly={busy !== null}
					enterKeyHint="go"
					required
					error={errorText('invalid-code', 'wrong-code')}
				/>
				{resendNotice && <output className="text-sm">{t('code.resent')}</output>}
				{formErrorBox}
				<Button type="submit" variant="plate" size="lg" disabled={busy !== null}>
					{busy === 'code-verify' && <Spinner data-icon="inline-start" aria-hidden />}
					{signUp ? t('signUp.confirm') : t('code.submit')}
				</Button>
				<div className="-mt-2 flex flex-col">
					<Button
						type="button"
						variant="quiet"
						onClick={() => void auth.resend()}
						disabled={busy !== null || cooldown > 0}
					>
						{busy === 'code-request' && <Spinner data-icon="inline-start" aria-hidden />}
						{cooldown > 0 ? t('code.resendIn', { seconds: cooldown }) : t('code.resend')}
					</Button>
					<Button
						type="button"
						variant="quiet"
						onClick={auth.changeAddress}
						disabled={busy !== null}
					>
						{t('otherEmail')}
					</Button>
				</div>
			</FieldGroup>
		</form>
	);
}
