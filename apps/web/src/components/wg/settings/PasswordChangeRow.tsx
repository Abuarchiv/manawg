'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { KeyIcon } from '@/components/ui/icons';
import { MailLinkSheet } from '@/components/wg/settings/MailLinkSheet';
import { RowButton, RowIcon, RowPill } from '@/components/wg/settings/rows';
import { authFailureMessage } from '@/components/wg/settings/settings-errors';
import { classifyAuthError } from '@/core/auth/password-errors';
import { useMessage } from '@/shared/i18n/message';

/** Password row for e-mail accounts: mails a link to set or change the password. */
export function PasswordChangeRow({ email }: { email: string }) {
	const t = useTranslations('settings');
	const m = useMessage();
	const [open, setOpen] = useState(false);
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [sent, setSent] = useState<string | null>(null);

	async function send(): Promise<void> {
		setBusy(true);
		setError(null);
		try {
			const { requestPasswordReset } = await import('@/core/auth/client');
			await requestPasswordReset(email);
			setSent(t('passwordChange.sent', { email }));
		} catch (error) {
			setError(m(authFailureMessage(classifyAuthError(error), 'settings.passwordChange.failed')));
		} finally {
			setBusy(false);
		}
	}

	return (
		<>
			<RowButton
				lead={
					<RowIcon>
						<KeyIcon />
					</RowIcon>
				}
				label={t('passwordChange.row')}
				detail={t('passwordChange.optional')}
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
				title={t('passwordChange.action')}
				explain={t('passwordChange.explain', { email })}
				submitLabel={t('passwordChange.submit')}
				busy={busy}
				error={error}
				sent={sent}
				onSubmit={() => void send()}
			/>
		</>
	);
}
