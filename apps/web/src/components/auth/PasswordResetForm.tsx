'use client';

import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { ErrorBox } from '@/components/app/ErrorBox';
import { EntryField } from '@/components/entry/EntryField';
import { Button } from '@/components/ui/button';
import { FieldGroup } from '@/components/ui/field';
import { Spinner } from '@/components/ui/spinner';
import { useToast } from '@/components/ui/Toast';
import { newPasswordFailure } from '@/core/auth/password-errors';
import { isNewPasswordTooShort, NEW_PASSWORD_MIN_LENGTH } from '@/core/auth/password-rules';
import { useMessage } from '@/shared/i18n/message';

const FIELD_ID = {
	password: 'reset-password',
	confirmation: 'reset-password-confirmation',
} as const;

/** Sets the new password of the account the recovery link signed in. */
export function PasswordResetForm({
	continueTo,
	onNewLink,
}: {
	/** Where to go once the new password is saved. */
	continueTo: string;
	/** The link has run out; leads to the request for another one. */
	onNewLink: () => void;
}) {
	const t = useTranslations('auth');
	const message = useMessage();
	const router = useRouter();
	const toast = useToast();
	const [busy, setBusy] = useState(false);
	const [password, setPassword] = useState('');
	const [confirmation, setConfirmation] = useState('');
	const [error, setError] = useState<{ field: keyof typeof FIELD_ID; text: string } | null>(null);
	// A failed save is not the fault of a field, so it never marks the inputs invalid.
	const [failed, setFailed] = useState(false);

	function reject(field: keyof typeof FIELD_ID, text: string): void {
		setError({ field, text });
		document.getElementById(FIELD_ID[field])?.focus();
	}

	async function submit(event: React.FormEvent<HTMLFormElement>): Promise<void> {
		event.preventDefault();
		if (busy) return;
		if (isNewPasswordTooShort(password)) {
			return reject('password', t('reset.tooShort', { min: NEW_PASSWORD_MIN_LENGTH }));
		}
		if (password !== confirmation) return reject('confirmation', t('mismatch'));
		setError(null);
		setFailed(false);
		setBusy(true);
		try {
			const { updatePassword } = await import('@/core/auth/client');
			await updatePassword(password);
			try {
				await fetch('/api/auth/recovery', { method: 'DELETE', credentials: 'same-origin' });
			} catch {
				// The marker expires quickly; a successful password update must still finish.
			}
			toast.success(t('reset.saved'));
			router.replace(continueTo);
		} catch (error) {
			const failure = newPasswordFailure(error);
			if (failure) reject('password', message(failure));
			else setFailed(true);
			setBusy(false);
		}
	}

	return (
		<form method="post" onSubmit={(event) => void submit(event)} noValidate>
			<FieldGroup>
				{(
					[
						['password', password, setPassword, t('fields.newPassword'), 'next'],
						['confirmation', confirmation, setConfirmation, t('fields.confirmPassword'), 'done'],
					] as const
				).map(([field, value, setValue, label, enterKeyHint]) => (
					<EntryField
						key={field}
						id={FIELD_ID[field]}
						label={label}
						hint={
							field === 'password' ? t('reset.hint', { min: NEW_PASSWORD_MIN_LENGTH }) : undefined
						}
						name={field === 'password' ? 'password' : 'passwordConfirmation'}
						type="password"
						value={value}
						onChange={(event) => {
							setValue(event.target.value);
							setError(null);
						}}
						autoComplete="new-password"
						minLength={NEW_PASSWORD_MIN_LENGTH}
						required
						readOnly={busy}
						enterKeyHint={enterKeyHint}
						error={error?.field === field ? error.text : null}
					/>
				))}
				{failed && <ErrorBox>{t('reset.failed')}</ErrorBox>}
				<Button type="submit" variant="plate" size="lg" disabled={busy}>
					{busy && <Spinner data-icon="inline-start" aria-hidden />}
					{busy ? t('reset.saving') : t('reset.save')}
				</Button>
				{failed && (
					<Button type="button" variant="quiet" onClick={onNewLink}>
						{t('reset.newLink')}
					</Button>
				)}
			</FieldGroup>
		</form>
	);
}
