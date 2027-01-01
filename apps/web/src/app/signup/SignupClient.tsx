'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { markJustSignedIn, startSocialLogin } from '@/app/login/start-flow';
import type { AuthView } from '@/components/auth/auth-form-shared';
import { CredentialsAuth } from '@/components/auth/CredentialsAuth';
import { useGoogleSignIn } from '@/components/auth/google-sign-in';
import { SocialLoginButtons } from '@/components/auth/SocialLoginButtons';
import { useAuthStage } from '@/components/auth/use-auth-stage';
import { EntryFrame } from '@/components/entry/EntryFrame';
import { LegalLinks } from '@/components/entry/LegalLinks';
import { authPageHref } from '@/core/auth/auth-intent';
import { extractInviteToken } from '@/core/utils/invite-token';
import posthog from '@/shared/lib/analytics';

/** Set once the step was counted; a module flag lasts for the page session without storing anything. */
let signupStartedSent = false;
let signupFormUsedSent = false;

/** Registration page: Google or e-mail/password, then back into the `/login` start flow. */
export function SignupClient({ intentQuery }: { intentQuery: string }) {
	const t = useTranslations('entry');
	const router = useRouter();
	const [credentialsBusy, setCredentialsBusy] = useState(false);
	const googleSignIn = useGoogleSignIn();
	const [view, setView] = useState<AuthView>('form');
	const intent = new URLSearchParams(intentQuery);
	const inviteToken = extractInviteToken(intent.get('next') ?? '');
	const afterAuthPath = authPageHref('/login', intentQuery);
	const stage = useAuthStage({
		view,
		inviteToken,
		title: t('register.title'),
		photo: 'house',
		description: inviteToken
			? t('register.inviteIntent')
			: intent.get('action') === 'create'
				? t('register.createIntent')
				: // The general sentence makes way where Google already fills the small screen.
					googleSignIn
					? undefined
					: t('register.defaultIntent'),
	});

	useEffect(() => {
		if (signupStartedSent) return;
		signupStartedSent = true;
		posthog.capture('signup_started');
	}, []);

	// The first letter typed or filled in tells a visitor who tries from one who only looks.
	useEffect(() => {
		if (signupFormUsedSent) return;
		const used = ({ target }: Event) => {
			// The language menu below the form is an input as well.
			if (!(target instanceof HTMLInputElement)) return;
			document.removeEventListener('input', used);
			signupFormUsedSent = true;
			posthog.capture('signup_form_used');
		};
		document.addEventListener('input', used);
		return () => document.removeEventListener('input', used);
	}, []);

	return (
		<EntryFrame {...stage} headingId="signup-heading">
			<CredentialsAuth
				mode="sign-up"
				next={afterAuthPath}
				onAuthenticated={() => {
					// An address that already has an account is signed in here, like on /login.
					markJustSignedIn();
					router.replace(afterAuthPath);
				}}
				onBusyChange={setCredentialsBusy}
				onViewChange={setView}
				prompt={
					<p className="text-center text-sm text-muted-foreground">
						{t('register.hasAccount')}{' '}
						<Link
							href={authPageHref('/login', intentQuery)}
							className="-my-3 inline-block py-3 font-medium text-foreground underline underline-offset-4"
						>
							{t('register.signIn')}
						</Link>
					</p>
				}
				providers={
					googleSignIn && (
						<SocialLoginButtons
							variant="sign-up"
							next={afterAuthPath}
							onOAuthStart={startSocialLogin}
							disabled={credentialsBusy}
						/>
					)
				}
			/>
			<LegalLinks registration className="mt-auto" />
		</EntryFrame>
	);
}
