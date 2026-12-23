'use client';

import { useTranslations } from 'next-intl';
import { useRef, useState } from 'react';
import { EntryField } from '@/components/entry/EntryField';
import { Button } from '@/components/ui/button';
import { FieldGroup } from '@/components/ui/field';
import { Spinner } from '@/components/ui/spinner';
import type { AuthFailure } from '@/core/auth/password-errors';
import { classifyAuthError } from '@/core/auth/password-errors';
import {
	GenericAuthError,
	isValidEmail,
	normalizeEmail,
	useResendCooldown,
} from './auth-form-shared';

const RESEND_COOLDOWN_SECONDS = 60;

/** Mails a link that resets the password; the answer never reveals whether there is an account. */
export function PasswordResetRequest({
	email,
	setEmail,
	sentTo,
	onSent,
}: {
	email: string;
	setEmail: (value: string) => void;
	/** The address the link went to; the page around it says so in its headline. */
	sentTo: string | null;
	onSent: (address: string) => void;
}) {
	const t = useTranslations('auth');
	const emailRef = useRef<HTMLInputElement>(null);
	const [busy, setBusy] = useState(false);
	const [invalid, setInvalid] = useState(false);
	const [failure, setFailure] = useState<AuthFailure | null>(null);
	const [cooldown, setCooldown] = useResendCooldown();

	async function submit(event: React.FormEvent<HTMLFormElement>): Promise<void> {
		event.preventDefault();
		if (busy || cooldown > 0) return;
		const address = sentTo ?? normalizeEmail(email);
		if (!isValidEmail(address)) {
			setInvalid(true);
			emailRef.current?.focus();
			return;
		}
		setBusy(true);
		setFailure(null);
		try {
			const { requestPasswordReset } = await import('@/core/auth/client');
			await requestPasswordReset(address);
			setCooldown(RESEND_COOLDOWN_SECONDS);
			onSent(address);
		} catch (error) {
			setFailure(classifyAuthError(error));
		} finally {
			setBusy(false);
		}
	}

	return (
		<form method="post" noValidate onSubmit={(event) => void submit(event)}>
			<FieldGroup>
				{sentTo ? (
					<div role="status" className="flex flex-col gap-2 text-body text-pretty">
						<p className="[overflow-wrap:anywhere]">{t('reset.sent', { email: sentTo })}</p>
						<p className="text-muted-foreground">{t('spamHint')}</p>
					</div>
				) : (
					<EntryField
						id="reset-request-email"
						label={t('fields.email')}
						ref={emailRef}
						name="email"
						type="email"
						value={email}
						onChange={(event) => {
							setEmail(event.target.value);
							setInvalid(false);
						}}
						readOnly={busy}
						autoComplete="email"
						inputMode="email"
						enterKeyHint="go"
						required
						error={invalid ? t('validEmail') : null}
					/>
				)}
				{failure && <GenericAuthError failure={failure} fallback={{ key: 'auth.failure.mail' }} />}
				<Button
					type="submit"
					size="lg"
					variant={sentTo ? 'secondary' : 'default'}
					disabled={busy || cooldown > 0}
				>
					{busy && <Spinner data-icon="inline-start" aria-hidden />}
					{cooldown > 0
						? t('resendIn', { seconds: cooldown })
						: t(sentTo ? 'reset.resend' : 'reset.sendLink')}
				</Button>
			</FieldGroup>
		</form>
	);
}
