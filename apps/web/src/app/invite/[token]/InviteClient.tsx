'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useEffect, useLayoutEffect, useState } from 'react';
import { useAccountNamePrefill } from '@/app/use-account-name-prefill';
import { ErrorBox } from '@/components/app/ErrorBox';
import { EntryField } from '@/components/entry/EntryField';
import { EntryFrame } from '@/components/entry/EntryFrame';
import { KnownName } from '@/components/entry/KnownName';
import { LegalLinks } from '@/components/entry/LegalLinks';
import { Button, buttonVariants } from '@/components/ui/button';
import { FieldGroup } from '@/components/ui/field';
import { Skeleton } from '@/components/ui/skeleton';
import { Spinner } from '@/components/ui/spinner';
import { type InvitePreview, invitePath } from '@/core/utils/invite-token';
import { cn } from '@/shared/lib/cn';
import { MEMBER_NAME_MAX_LENGTH } from '@/shared/lib/limits';
import { AskForNewLink } from './AskForNewLink';
import { useInviteJoin } from './use-invite-join';

/** The page behind an invitation link: sign in if needed, show the WG, ask for a name, join. */
export function InviteClient({
	token,
	guest,
}: {
	token: string;
	/** Read by the server for a visitor without a session cookie, so the page starts complete. */
	guest: InvitePreview | null;
}) {
	const t = useTranslations('entry');
	const ts = useTranslations('entry.start');
	const router = useRouter();
	const {
		phase,
		preview,
		name,
		setName,
		error,
		nameInvalid,
		busy,
		join,
		joinAsGuest,
		joinOnReturn,
		retry,
		deadMessage,
	} = useInviteJoin(token, guest);
	const nameLookedUp = useAccountNamePrefill(phase.kind === 'ready', setName);
	// With the account name known, joining is one tap; the field only opens on request or on a name
	// error. It waits for the name lookup, so it neither flashes open nor opens the keyboard early.
	const [editing, setEditing] = useState(false);
	const noName = name.trim() === '';
	const showField = nameLookedUp && (editing || nameInvalid || noName);
	useEffect(() => {
		if (nameLookedUp && noName) document.getElementById('join-name')?.focus();
	}, [nameLookedUp, noName]);
	// biome-ignore lint/correctness/useExhaustiveDependencies: once, when the account name is known, and before the paint, so the button never asks for a tap it does not need.
	useLayoutEffect(() => {
		if (nameLookedUp) joinOnReturn();
	}, [nameLookedUp]);
	const next = encodeURIComponent(invitePath(token));
	const lead = (
		<p className="min-w-0 text-lg font-semibold text-balance [overflow-wrap:anywhere]">
			{preview?.inviterName
				? t('invite.inviterLine', { inviter: preview.inviterName })
				: t('invite.anonymousLine')}
		</p>
	);

	if (phase.kind === 'signed-out') {
		return (
			<EntryFrame
				title={preview?.wgName ?? t('invite.title')}
				lead={preview && lead}
				headingId="invite-heading"
				description={t('invite.guestReason')}
				photo="banquet"
				tall
				stage={
					preview &&
					preview.memberCount >= 2 && (
						<p className="text-body font-medium">
							{t('invite.guestMembers', { count: preview.memberCount })}
						</p>
					)
				}
			>
				<div className="flex flex-col gap-2.5">
					<Link
						href={`/signup?next=${next}`}
						onClick={joinAsGuest}
						className={buttonVariants({ variant: 'plate', size: 'lg' })}
					>
						{t('invite.joinFlat')}
					</Link>
					<p className="text-center text-sm text-balance text-muted-foreground">
						{t('invite.accountNext')}
					</p>
					<Link href={`/login?next=${next}`} className={buttonVariants({ variant: 'quiet' })}>
						{t('invite.haveAccount')}
					</Link>
				</div>
				<LegalLinks registration />
			</EntryFrame>
		);
	}

	if (phase.kind === 'dead') {
		return (
			<EntryFrame title={t('invite.invalidTitle')} headingId="invite-heading" photo="messenger">
				<p role="alert" className="text-body text-pretty">
					{deadMessage}
				</p>
				<AskForNewLink />
				{/* Most who end up here have no account yet, so no word of "your flats". */}
				<Link href="/" className={cn(buttonVariants({ variant: 'quiet' }), 'mt-auto')}>
					{t('offline.home')}
				</Link>
			</EntryFrame>
		);
	}

	if (phase.kind === 'error') {
		return (
			<EntryFrame title={t('invite.heading')} headingId="invite-heading" photo="banquet" tall>
				<ErrorBox>{t('invite.checkFailed')}</ErrorBox>
				<Button type="button" variant="plate" size="lg" onClick={retry}>
					{t('invite.recheck')}
				</Button>
			</EntryFrame>
		);
	}

	if (phase.kind === 'loading') {
		return (
			<EntryFrame title={t('invite.heading')} headingId="invite-heading" photo="banquet" tall>
				<output
					aria-live="polite"
					aria-label={t('invite.checking')}
					className="flex flex-col gap-2.5"
				>
					<Skeleton className="h-6 w-3/4" />
					<Skeleton className="mt-3 h-12 w-full rounded-full" />
					<span className="sr-only">{t('invite.checking')}</span>
				</output>
			</EntryFrame>
		);
	}

	return (
		<EntryFrame
			title={phase.wgName}
			lead={lead}
			headingId="invite-heading"
			description={t('invite.joinBody')}
			photo="banquet"
			tall
			onBack={() => router.push('/login')}
			backDisabled={busy}
		>
			<form
				noValidate
				onSubmit={(event) => {
					event.preventDefault();
					void join();
				}}
				className="flex flex-col gap-6"
			>
				{showField ? (
					<FieldGroup>
						<EntryField
							id="join-name"
							label={ts('displayName')}
							placeholder={ts('displayNamePlaceholder')}
							value={name}
							onChange={(event) => {
								setEditing(true);
								setName(event.target.value);
							}}
							maxLength={MEMBER_NAME_MAX_LENGTH}
							autoComplete="given-name"
							autoFocus={editing || nameInvalid}
							required
							error={nameInvalid ? error : null}
							enterKeyHint="done"
						/>
					</FieldGroup>
				) : noName ? (
					<Skeleton className="h-12 w-full rounded-full" />
				) : (
					<KnownName name={name.trim()} onEdit={() => setEditing(true)} disabled={busy} />
				)}
				{error && !nameInvalid && <ErrorBox id="join-name-form-error">{error}</ErrorBox>}
				<Button type="submit" variant="plate" size="lg" disabled={busy || !nameLookedUp}>
					{busy && <Spinner data-icon="inline-start" aria-hidden />}
					{busy
						? t('invite.joining')
						: showField || !nameLookedUp
							? t('invite.join')
							: t('invite.joinAs', { name: name.trim() })}
				</Button>
			</form>
		</EntryFrame>
	);
}
