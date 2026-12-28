'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { rememberLogoutNotice } from '@/components/entry/LogoutNotice';
import { useConfirmLogoutDiscard } from '@/components/entry/use-confirm-logout-discard';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { RowButton } from '@/components/wg/settings/rows';
import type { WgSummary } from '@/components/wg/WgContextProvider';
import type { SessionMember } from '@/core/auth/local-account';

export function AccountSignOutSection({
	wg,
	identity,
}: {
	wg: WgSummary;
	identity: SessionMember;
}) {
	const t = useTranslations('settings.signOut');
	const { confirmDiscard, dialog } = useConfirmLogoutDiscard();
	const [everywhereAsked, setEverywhereAsked] = useState(false);
	const [accountSignOutPending, setAccountSignOutPending] = useState<'here' | 'everywhere' | null>(
		null,
	);
	const [accountSignOutError, setAccountSignOutError] = useState<string | null>(null);

	async function handleAccountSignOut(everywhere: boolean): Promise<void> {
		if (accountSignOutPending) return;
		setAccountSignOutPending(everywhere ? 'everywhere' : 'here');
		setAccountSignOutError(null);
		try {
			const { signOutSocialAccount } = await import('@/core/auth/client');
			const { pushCleanup, cancelled } = await signOutSocialAccount(
				[
					{
						code: wg.shareCode,
						memberId: identity.memberId,
					},
				],
				{ confirmDiscard, everywhere },
			);
			if (cancelled) return;
			// Local data is gone, so the visitor leaves the household screen either way; a failed
			// push cleanup is told on the page they land on.
			if (pushCleanup === 'failed') {
				rememberLogoutNotice(t('pushNotice'));
			}
			// A full load, not router.push: the client router cache (staleTimes 300 s) and in-memory
			// state still hold this account's WG pages for whoever uses the browser next.
			window.location.assign('/');
		} catch {
			setAccountSignOutError(t('failed'));
		} finally {
			setAccountSignOutPending(null);
		}
	}

	return (
		<div>
			<RowButton
				onClick={() => void handleAccountSignOut(false)}
				disabled={accountSignOutPending !== null}
				label={accountSignOutPending === 'here' ? t('pending') : t('account')}
			/>
			<RowButton
				onClick={() => setEverywhereAsked(true)}
				disabled={accountSignOutPending !== null}
				label={accountSignOutPending === 'everywhere' ? t('pending') : t('everywhere')}
			/>
			{accountSignOutError && (
				<Alert variant="destructive">
					<AlertDescription>{accountSignOutError}</AlertDescription>
				</Alert>
			)}
			<ConfirmDialog
				open={everywhereAsked}
				onClose={() => setEverywhereAsked(false)}
				onConfirm={() => void handleAccountSignOut(true)}
				title={t('everywhereTitle')}
				description={t('everywhereText')}
				confirmLabel={t('everywhereConfirm')}
			/>
			{dialog}
		</div>
	);
}
