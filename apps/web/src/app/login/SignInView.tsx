import { useTranslations } from 'next-intl';
import { type ReactNode, useState } from 'react';
import type { AuthView } from '@/components/auth/auth-form-shared';
import { CredentialsAuth } from '@/components/auth/CredentialsAuth';
import { useGoogleSignIn } from '@/components/auth/google-sign-in';
import { SignUpPrompt } from '@/components/auth/SignUpPrompt';
import { SocialLoginButtons } from '@/components/auth/SocialLoginButtons';
import type { useAuthStage } from '@/components/auth/use-auth-stage';
import { EntryFrame } from '@/components/entry/EntryFrame';
import { LegalLinks } from '@/components/entry/LegalLinks';
import { RetryNotice } from '@/components/entry/RetryNotice';
import { AuthCheckingSkeleton } from './AuthCheckingSkeleton';
import { startSocialLogin } from './start-flow';
import type { AuthState } from './use-account-wgs';

/** `/login` without a session: the form, or the check whether there is one. */
export function SignInView({
	stage,
	authState,
	checkingSession,
	retried,
	onRetry,
	nextPath,
	backHref,
	onAuthenticated,
	onViewChange,
	children,
}: {
	stage: ReturnType<typeof useAuthStage>;
	authState: AuthState;
	/** Someone was signed in here before, so their flats are most likely about to appear. */
	checkingSession: boolean;
	/** The check runs again after it failed. */
	retried: boolean;
	onRetry: () => void;
	/** Where to go after the sign-in, itself a `/login` address. */
	nextPath: string;
	backHref: string;
	onAuthenticated: () => void;
	onViewChange: (view: AuthView) => void;
	/** Notices above the form. */
	children: ReactNode;
}) {
	const t = useTranslations('entry.start');
	const googleSignIn = useGoogleSignIn();
	const [busy, setBusy] = useState(false);
	return (
		<EntryFrame
			{...(checkingSession
				? { title: t('titleChoose'), photo: 'house' as const, tall: true }
				: stage)}
			headingId="auth-heading"
			backHref={backHref}
		>
			{children}
			{(authState === 'error' || (retried && authState === 'loading')) && (
				<RetryNotice message={t('authCheckFailed')} loading={retried} onRetry={onRetry} />
			)}
			{authState === 'loading' ? (
				<AuthCheckingSkeleton checkingSession={checkingSession} />
			) : (
				<CredentialsAuth
					next={nextPath}
					onAuthenticated={onAuthenticated}
					onBusyChange={setBusy}
					onViewChange={onViewChange}
					providers={
						googleSignIn && (
							<SocialLoginButtons next={nextPath} onOAuthStart={startSocialLogin} disabled={busy} />
						)
					}
					prompt={<SignUpPrompt intentQuery={nextPath.split('?')[1] ?? ''} />}
				/>
			)}
			{!checkingSession && <LegalLinks consent className="mt-auto" />}
		</EntryFrame>
	);
}
