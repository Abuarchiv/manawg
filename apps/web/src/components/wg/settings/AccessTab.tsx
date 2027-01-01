'use client';

import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { useGoogleSignIn } from '@/components/auth/google-sign-in';
import { SocialLoginButtons, type SocialProvider } from '@/components/auth/SocialLoginButtons';
import { Alert, AlertDescription } from '@/components/ui/alert';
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
import { useNewParam } from '@/shared/lib/use-new-param';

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
	const tSocial = useTranslations('auth.social');
	const tWgs = useTranslations('settings.accountWgs');
	const googleSignIn = useGoogleSignIn();
	const googleLinked = useGoogleLinked();
	const accountEmail = usePasswordAccountEmail();
	const [linkTaken, setLinkTaken] = useState(false);
	// What the callback reports after a try to link.
	useNewParam((value) => setLinkTaken(value === 'link_taken'), 'error');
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
						<div className="flex flex-col gap-3 py-2">
							{linkTaken && (
								<Alert variant="destructive">
									<AlertDescription>{tSocial('linkTaken')}</AlertDescription>
								</Alert>
							)}
							<SocialLoginButtons
								variant="link"
								next={settingsReturnPath}
								onOAuthStart={(provider, next) => {
									setLinkTaken(false);
									return linkSocialIdentity(provider, next);
								}}
							/>
						</div>
					)}
					<AccountSignOutSection wg={wg} identity={identity} />
				</div>
			</Group>
			<RowLink
				href="/login"
				lead={
					<span className="flex size-10 shrink-0 items-center justify-center">
						<ThingPhoto thing="box" box={44} />
					</span>
				}
				label={tWgs('addAnother')}
			/>
			<AgentsSection memberId={identity.memberId} />
			<DangerZoneSection wg={wg} members={members} identity={identity} debts={debts} />
		</>
	);
}
