'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { ErrorBox } from '@/components/app/ErrorBox';
import { AccountEnd } from '@/components/entry/AccountEnd';
import { useConfirmLogoutDiscard } from '@/components/entry/use-confirm-logout-discard';

// Signed-in users without a WG never reach WG settings, so offer sign-out and deletion here.
export function SignOutActions({ onSignedOut }: { onSignedOut: () => void }) {
	const t = useTranslations('entry.signOut');
	const { confirmDiscard, dialog } = useConfirmLogoutDiscard();
	const [signingOut, setSigningOut] = useState(false);
	const [signOutError, setSignOutError] = useState(false);

	// Wrong Google account on a WG-less home: end the session instead of forcing deletion.
	async function signOut(): Promise<void> {
		if (signingOut) return;
		setSigningOut(true);
		setSignOutError(false);
		try {
			const { signOutSocialAccount } = await import('@/core/auth/client');
			const { cancelled } = await signOutSocialAccount([], { confirmDiscard });
			if (!cancelled) onSignedOut();
		} catch {
			setSignOutError(true);
		} finally {
			setSigningOut(false);
		}
	}

	return (
		<div className="flex flex-col gap-2">
			{signOutError && <ErrorBox>{t('failed')}</ErrorBox>}
			<AccountEnd
				switching={signingOut}
				disabled={signingOut}
				onSwitch={() => void signOut()}
				deletable
			/>
			{dialog}
		</div>
	);
}
