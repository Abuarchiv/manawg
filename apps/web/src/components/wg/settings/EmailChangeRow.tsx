'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { isValidEmail, normalizeEmail } from '@/components/auth/auth-form-shared';
import { Field, FieldLabel } from '@/components/ui/field';
import { MailIcon } from '@/components/ui/icons';
import { Input } from '@/components/ui/input';
import { MailLinkSheet } from '@/components/wg/settings/MailLinkSheet';
import { RowButton, RowIcon, RowPill } from '@/components/wg/settings/rows';
import { authFailureMessage } from '@/components/wg/settings/settings-errors';
import { classifyAuthError } from '@/core/auth/password-errors';
import { useMessage } from '@/shared/i18n/message';

/** E-mail change for password accounts: the new address only takes over once its link is opened. */
export function EmailChangeRow({ current, returnPath }: { current: string; returnPath: string }) {
	const t = useTranslations('settings');
	const m = useMessage();
	const [open, setOpen] = useState(false);
	const [email, setEmail] = useState('');
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [sent, setSent] = useState<string | null>(null);
	// A long address breaks behind the @ before it breaks anywhere else.
	const domain = current.indexOf('@') + 1;

	async function submit(): Promise<void> {
		const next = normalizeEmail(email);
		if (!isValidEmail(next) || next === current) {
			setError(t(next === current ? 'emailChange.same' : 'emailChange.invalid'));
			document.getElementById('email-change')?.focus();
			return;
		}
		setBusy(true);
		setError(null);
		try {
			const { requestEmailChange } = await import('@/core/auth/client');
			await requestEmailChange(next, returnPath);
			setSent(t('emailChange.sent', { next, current }));
			setEmail('');
		} catch (error) {
			const code = error !== null && typeof error === 'object' ? Reflect.get(error, 'code') : '';
			setError(
				code === 'email_exists'
					? t('emailChange.exists')
					: m(authFailureMessage(classifyAuthError(error), 'settings.emailChange.failed')),
			);
		} finally {
			setBusy(false);
		}
	}

	return (
		<>
			<RowButton
				lead={
					<RowIcon>
						<MailIcon />
					</RowIcon>
				}
				label={t('emailChange.row')}
				detail={
					<>
						{current.slice(0, domain)}
						<wbr />
						{current.slice(domain)}
					</>
				}
				onClick={() => {
					setError(null);
					setSent(null);
					setOpen(true);
				}}
			>
				<RowPill>{t('actions.change')}</RowPill>
			</RowButton>
			<MailLinkSheet
				open={open}
				onOpenChange={setOpen}
				title={t('emailChange.open')}
				explain={t('emailChange.explain', { current })}
				submitLabel={t('emailChange.submit')}
				busy={busy}
				error={error}
				sent={sent}
				onSubmit={() => void submit()}
			>
				<Field>
					<FieldLabel htmlFor="email-change">{t('emailChange.label')}</FieldLabel>
					<Input
						id="email-change"
						name="email"
						type="email"
						value={email}
						onChange={(event) => setEmail(event.target.value)}
						readOnly={busy}
						autoComplete="email"
						enterKeyHint="go"
						inputMode="email"
						required
					/>
				</Field>
			</MailLinkSheet>
		</>
	);
}
