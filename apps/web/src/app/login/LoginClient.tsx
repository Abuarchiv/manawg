'use client';

import dynamic from 'next/dynamic';
import { useRouter, useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import { useAccountNamePrefill } from '@/app/use-account-name-prefill';
import { ErrorBox } from '@/components/app/ErrorBox';
import type { AuthView } from '@/components/auth/auth-form-shared';
import { useAuthStage } from '@/components/auth/use-auth-stage';
import { AccountEnd } from '@/components/entry/AccountEnd';
import { EntryFrame } from '@/components/entry/EntryFrame';
import type { StagePicture } from '@/components/entry/StagePhoto';
import { useConfirmLogoutDiscard } from '@/components/entry/use-confirm-logout-discard';
import { isAuthPagePath } from '@/core/auth/auth-intent';
import { safeNextPath, withHash } from '@/core/auth/next-path';
import { extractInviteToken, invitePath } from '@/core/utils/invite-token';
import { normalizeShareCode } from '@/core/utils/share-code';
import { useMessage } from '@/shared/i18n/message';
import { whenOnline } from '@/shared/lib/when-online';
import { ChooseStep } from './ChooseStep';
import { CreateStep } from './CreateStep';
import { JoinInviteStep } from './JoinInviteStep';
import { SignInView } from './SignInView';
import { StartNotices } from './StartNotices';
import {
	CREATED_PARAM,
	getLoginIntentFromSearch,
	getWgCodeFromPath,
	resolveInviteInput,
	type StartStep,
} from './start-flow';
import { useAccountWgs } from './use-account-wgs';
import { useBusyLock } from './use-busy-lock';
import { useClearCallbackError } from './use-clear-callback-error';
import { useCreateWg } from './use-create-wg';
import { useDocumentTitle } from './use-document-title';
import { useSaveStartDraft, useStartDraft } from './use-start-draft';
import { useStartError } from './use-start-error';
import { useStepHistory } from './use-step-history';

/** Follows only a created flat; its QR sheet stays out of the first load of the sign-in page. */
const InviteStep = dynamic(
	whenOnline(() => import('./InviteStep').then((mod) => mod.InviteStep)),
	{ ssr: false },
);

export function LoginClient({
	appOrigin,
	sessionHint,
}: {
	appOrigin: string;
	/** The request came from a browser marked as signed in; everyone else gets the form at once. */
	sessionHint: boolean;
}) {
	const t = useTranslations('entry.start');
	const te = useTranslations('entry');
	const ts = useTranslations('entry.share');
	const render = useMessage();
	const router = useRouter();
	const searchParams = useSearchParams();
	// The entry fragment is client-only; it is read after mount so server and client markup match.
	const [entryHash, setEntryHash] = useState('');
	useEffect(() => {
		setEntryHash(window.location.hash);
	}, []);
	const {
		step,
		setStep,
		wgName,
		setWgName,
		creatorName,
		setCreatorName,
		inviteLink,
		setInviteLink,
		currency,
		pickedCurrency,
		setPickedCurrency,
		interactive,
		resetDraft,
	} = useStartDraft();
	const { busy, busyRef, setBusy } = useBusyLock();
	const { error, invalidField, clearError, setFormError, setFieldError } = useStartError();
	const [accountSwitchError, setAccountSwitchError] = useState<string | null>(null);
	const [switching, setSwitching] = useState(false);
	const [authView, setAuthView] = useState<AuthView>('form');
	// Keeps the retry button mounted (and focused) while the check reruns.
	const [retried, setRetried] = useState(false);
	const {
		accountWgs,
		setAccountWgs,
		authState,
		checkingSession,
		setAuthState,
		retryAuth,
		handleAuthenticated,
		signedInHere,
	} = useAccountWgs({ interactive, step, clearError, expectSession: sessionHint });
	const nameSettled = useAccountNamePrefill(authState === 'authenticated', setCreatorName);
	// The account name can arrive after an early submit; the "name missing" error must not outlive it.
	useEffect(() => {
		if (invalidField === 'creatorName' && creatorName.trim()) clearError();
	}, [creatorName, invalidField, clearError]);
	useSaveStartDraft({ interactive, step, wgName, creatorName, pickedCurrency });
	const { goTo, goBack } = useStepHistory({
		interactive,
		step,
		setStep,
		onPop: clearError,
		canEnter: (target) => (target === 'invite' ? createdWg !== null : true),
	});

	function loginNextPath(): string {
		const params = new URLSearchParams();
		if (step === 'create') params.set('action', 'create');
		const invite = getLoginIntentFromSearch(searchParams.toString()).inviteToken;
		const next = invite
			? invitePath(invite)
			: withHash(safeNextPath(searchParams.get('next')), entryHash);
		if (next !== '/' && !isAuthPagePath(next)) params.set('next', next);
		const query = params.toString();
		return query ? `/login?${query}` : '/login';
	}

	function explorationHref(): string {
		const invite = getLoginIntentFromSearch(searchParams.toString()).inviteToken;
		return invite ? `/?invite=${encodeURIComponent(invite)}` : '/';
	}

	function returnToSignIn(): void {
		setAuthState('signed-out');
		clearError();
		router.replace(loginNextPath());
	}

	useEffect(() => {
		if (authState !== 'loading') setRetried(false);
	}, [authState]);

	const { confirmDiscard, dialog: logoutDiscardDialog } = useConfirmLogoutDiscard();
	const errorActions = { clearError, setFormError, setFieldError };
	const { createdWg, setCreatedWg, createWg } = useCreateWg({
		wgName,
		creatorName,
		currency,
		setStep: goTo,
		busyRef,
		setBusy,
		...errorActions,
		returnToSignIn,
	});

	function openInvite(): void {
		const result = resolveInviteInput(inviteLink);
		if ('error' in result) {
			setFieldError('inviteLink', render(result.error));
			return;
		}
		router.push(invitePath(result.token));
	}

	async function switchAccount(): Promise<void> {
		if (busyRef.current) return;
		busyRef.current = true;
		setBusy(true);
		setSwitching(true);
		setAccountSwitchError(null);
		try {
			const { signOutSocialAccount } = await import('@/core/auth/client');
			const pushTargets = accountWgs.flatMap((wg) =>
				wg.memberId ? [{ code: wg.code, memberId: wg.memberId }] : [],
			);
			const { pushCleanup, cancelled } = await signOutSocialAccount(pushTargets, {
				confirmDiscard,
			});
			if (cancelled) return;
			// Drops the previous account's pages from the client router cache.
			router.refresh();
			resetDraft(getLoginIntentFromSearch(searchParams.toString()));
			setCreatedWg(null);
			clearError();
			setAccountWgs([]);
			setAuthState('signed-out');
			if (pushCleanup === 'failed') {
				setAccountSwitchError(t('pushFailed'));
			}
		} catch {
			setAccountSwitchError(te('signOut.failed'));
		} finally {
			busyRef.current = false;
			setBusy(false);
			setSwitching(false);
		}
	}

	// The invite step gets its own URL so a reload shows the invitation again.
	useEffect(() => {
		if (step !== 'invite' || !createdWg) return;
		const url = `/login?${CREATED_PARAM}=${encodeURIComponent(createdWg.code)}`;
		window.history.replaceState(window.history.state, '', url);
	}, [step, createdWg]);
	// After a reload the created WG comes back from the account's list; without it, the picker.
	useEffect(() => {
		if (authState !== 'authenticated' || step !== 'invite' || createdWg) return;
		const code = normalizeShareCode(searchParams.get(CREATED_PARAM) ?? '');
		const wg = accountWgs.find((accountWg) => accountWg.code === code);
		if (wg?.memberId) {
			setCreatedWg({ code: wg.code, name: wg.name, memberId: wg.memberId });
			return;
		}
		window.history.replaceState(window.history.state, '', '/login');
		setStep('choose');
	}, [accountWgs, authState, createdWg, searchParams, setCreatedWg, setStep, step]);

	// Back to the choose step drops the focused button; land on the heading instead.
	const previousStepRef = useRef(step);
	useEffect(() => {
		if (previousStepRef.current !== step && step === 'choose') {
			document.getElementById('start-heading')?.focus();
		}
		previousStepRef.current = step;
	}, [step]);

	const invited =
		getLoginIntentFromSearch(searchParams.toString()).inviteToken ||
		extractInviteToken(safeNextPath(searchParams.get('next')));
	const signedOut = authState !== 'authenticated' && !checkingSession;
	const authStage = useAuthStage({
		view: authView,
		inviteToken: signedOut ? invited : '',
		title: t('titleSignIn'),
		photo: 'house',
		description: step === 'create' ? t('signInCreate') : invited ? t('signInInvite') : undefined,
	});
	const stepTitle = {
		choose: accountWgs.length > 1 ? te('membership.title') : t('titleChoose'),
		create: t('titleCreate'),
		join: t('titleJoin'),
		invite: t('titleCreated'),
	}[step];
	const title = signedOut ? authStage.title : checkingSession ? t('titleChoose') : stepTitle;
	// The steps share one URL, so the server title cannot follow them.
	const stepAnnouncement = useDocumentTitle(`${title} — ManaWG`);
	useClearCallbackError(signedInHere);

	const movedOut = searchParams.get('reason') === 'moved_out';
	const deniedWgCode = (() => {
		const code = getWgCodeFromPath(safeNextPath(searchParams.get('next')));
		return code && !accountWgs.some((accountWg) => accountWg.code === code) ? code : null;
	})();

	const announcement = (
		<p role="status" className="sr-only">
			{stepAnnouncement}
		</p>
	);

	if (authState !== 'authenticated') {
		return (
			<SignInView
				stage={authStage}
				authState={authState}
				checkingSession={checkingSession}
				retried={retried}
				onRetry={() => {
					setRetried(true);
					retryAuth();
				}}
				nextPath={loginNextPath()}
				backHref={explorationHref()}
				onAuthenticated={handleAuthenticated}
				onViewChange={setAuthView}
			>
				{announcement}
				{accountSwitchError && <ErrorBox>{accountSwitchError}</ErrorBox>}
				<StartNotices search={searchParams.toString()} signedIn={false} />
			</SignInView>
		);
	}

	const hasFlats = accountWgs.length > 0;
	const view = {
		choose: {
			photo: 'house',
			text: hasFlats ? undefined : t('descChooseNone'),
		},
		create: { photo: 'ship', text: t('descCreate') },
		join: { photo: 'sandal', text: undefined },
		invite: { photo: 'banquet', text: ts('why') },
	} as const satisfies Record<StartStep, { photo: StagePicture; text: string | undefined }>;
	return (
		<EntryFrame
			headingId="start-heading"
			// The new flat greets with its name.
			title={step === 'invite' ? (createdWg?.name ?? title) : title}
			lead={step === 'invite' && <p className="text-lg font-semibold">{title}</p>}
			description={view[step].text}
			photo={view[step].photo}
			tall={step === 'invite' || (step === 'choose' && !hasFlats)}
			backHref={explorationHref()}
			onBack={step === 'create' || step === 'join' ? () => goBack('choose') : undefined}
			backDisabled={busy}
		>
			{announcement}
			<StartNotices search={searchParams.toString()} signedIn />
			{accountSwitchError && <ErrorBox>{accountSwitchError}</ErrorBox>}
			{deniedWgCode && step === 'choose' && (
				<ErrorBox>
					{movedOut
						? t('movedOut', { code: deniedWgCode })
						: t('deniedLink', { code: deniedWgCode })}
				</ErrorBox>
			)}
			{step === 'choose' && (
				<ChooseStep
					accountWgs={accountWgs}
					interactive={interactive}
					busy={busy}
					onCreate={() => goTo('create')}
					onJoin={() => goTo('join')}
				/>
			)}
			{step === 'create' && (
				<CreateStep
					wgName={wgName}
					onWgNameChange={setWgName}
					currency={currency}
					onCurrencyChange={setPickedCurrency}
					creatorName={creatorName}
					nameSettled={nameSettled}
					onCreatorNameChange={setCreatorName}
					error={error}
					invalidField={invalidField}
					clearError={clearError}
					busy={busy}
					onSubmit={() => void createWg()}
				/>
			)}
			{step === 'invite' && createdWg && (
				<InviteStep
					code={createdWg.code}
					wgName={createdWg.name}
					memberId={createdWg.memberId}
					onSkip={() => router.push(`/wg/${encodeURIComponent(createdWg.code)}`)}
				/>
			)}
			{step === 'join' && (
				<JoinInviteStep
					appOrigin={appOrigin}
					inviteLink={inviteLink}
					onInviteLinkChange={setInviteLink}
					error={error}
					invalidField={invalidField}
					clearError={clearError}
					onSubmit={openInvite}
				/>
			)}
			{(step === 'choose' || step === 'create') && (
				<AccountEnd
					switching={switching}
					disabled={busy}
					onSwitch={() => void switchAccount()}
					// Without a WG there are no WG settings, so deletion is offered here (GDPR Art. 17).
					deletable={step === 'choose' && !hasFlats}
				/>
			)}
			{logoutDiscardDialog}
		</EntryFrame>
	);
}
