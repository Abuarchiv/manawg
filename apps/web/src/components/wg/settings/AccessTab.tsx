'use client';

import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { useGoogleSignIn } from '@/components/auth/google-sign-in';
import { SocialLoginButtons, type SocialProvider } from '@/components/auth/SocialLoginButtons';
import { ThingPhoto } from '@/components/ui/thing';
import type { OpenDebt } from '@/components/wg/MemberDeactivateDialog';
import { AccountSignOutSection } from '@/components/wg/settings/AccountSignOutSection';
import { AgentsSection } from '@/components/wg/settings/AgentsSection';
import { DangerZoneSection } from '@/components/wg/settings/DangerZoneSection';
import { EmailChangeRow } from '@/components/wg/settings/EmailChangeRow';
import { InvitesSection } from '@/components/wg/settings/InvitesSection';
import { MovedOutSection } from '@/components/wg/settings/MovedOutSection';
import { PasswordChangeRow } from '@/components/wg/settings/PasswordChangeRow';
import { Group, Row, RowLink } from '@/components/wg/settings/rows';
import type { InviteLink } from '@/components/wg/settings/use-invite-link';
import type { Member, WgSummary } from '@/components/wg/WgContextProvider';
import type { SessionMember } from '@/core/auth/local-account';

interface AccessTabProps {
	wg: WgSummary;
	members: Member[];
	identity: SessionMember;
	inviteLink: InviteLink;
	debts: readonly OpenDebt[] | null | undefined;
}

async function linkSocialIdentity(provider: SocialProvider, next: string): Promise<void> {
	const { linkSocialIdentity } = await import('@/core/auth/client');
	await linkSocialIdentity(provider, next);
}

function useGoogleLinked(): boolean {
	const [linked, setLinked] = useState(false);
	useEffect(() => {
		let active = true;
		import('@/core/auth/client')
			.then(({ hasLinkedIdentity }) => hasLinkedIdentity('google'))
			.then((value) => {
				if (active) setLinked(value);
			})
			// Without an answer the button stays visible; a failure while linking is explained there.
			.catch(() => {});
		return () => {
			active = false;
		};
	}, []);
	return linked;
}

/** The account e-mail for accounts that sign in by e-mail; null for others and while unknown. */
function usePasswordAccountEmail(): string | null {
	const [email, setEmail] = useState<string | null>(null);
	useEffect(() => {
		let active = true;
		import('@/core/auth/client')
			.then(({ getEmailAccount }) => getEmailAccount())
			.then((account) => {
				if (active && account?.hasPassword) setEmail(account.email);
			})
			// Without an answer the rows stay hidden; sign-in and reset remain available.
			.catch(() => {});
		return () => {
			active = false;
		};
	}, []);
	return email;
}

export function AccessTab({ wg, members, identity, inviteLink, debts }: AccessTabProps) {
	const t = useTranslations('settings.accessTab');
	const tWgs = useTranslations('settings.accountWgs');
	const googleSignIn = useGoogleSignIn();
	const googleLinked = useGoogleLinked();
	const accountEmail = usePasswordAccountEmail();
	const settingsReturnPath = `/wg/${encodeURIComponent(wg.shareCode)}/settings#access`;

	return (
		<>
			<InvitesSection wg={wg} identity={identity} link={inviteLink} />
			<MovedOutSection />
			<Group title={t('signIn')}>
				<div>
					{accountEmail && (
						<>
							<EmailChangeRow current={accountEmail} returnPath={settingsReturnPath} />
							<PasswordChangeRow email={accountEmail} />
						</>
					)}
					{googleLinked && <Row label={t('google')} detail={t('googleLinked')} />}
					{!googleLinked && googleSignIn && (
						<div className="py-2">
							<SocialLoginButtons
								variant="link"
								next={settingsReturnPath}
								onOAuthStart={linkSocialIdentity}
							/>
						</div>
					)}
					<AccountSignOutSection wg={wg} identity={identity} />
				</div>
			</Group>
			<Group title={tWgs('title')}>
				<RowLink
					href="/login"
					lead={
						<span className="flex size-10 shrink-0 items-center justify-center">
							<ThingPhoto thing="box" box={44} />
						</span>
					}
					label={tWgs('addAnother')}
				/>
			</Group>
			<AgentsSection memberId={identity.memberId} />
			<DangerZoneSection wg={wg} members={members} identity={identity} debts={debts} />
		</>
	);
}
