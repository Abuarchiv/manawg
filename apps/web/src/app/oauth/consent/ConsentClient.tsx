'use client';

import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { ErrorBox } from '@/components/app/ErrorBox';
import { EntryFrame } from '@/components/entry/EntryFrame';
import { Button, buttonVariants } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Spinner } from '@/components/ui/spinner';
import { useAgentConsent } from './use-agent-consent';

/** OAuth consent for an AI agent: sign in if needed, show who asks and what it may do, decide. */
export function ConsentClient({ authorizationId }: { authorizationId: string }) {
	const t = useTranslations('entry.agentConsent');
	const { phase, decision, decideFailed, decide, retry } = useAgentConsent(authorizationId);
	const next = encodeURIComponent(
		`/oauth/consent?authorization_id=${encodeURIComponent(authorizationId)}`,
	);

	if (phase.kind === 'signed-out') {
		return (
			<EntryFrame
				title={t('title')}
				headingId="consent-heading"
				description={t('signInBody')}
				photo="sphinx"
				tall
			>
				<div className="flex flex-col gap-2.5">
					<Link
						href={`/login?next=${next}`}
						className={buttonVariants({ variant: 'plate', size: 'lg' })}
					>
						{t('signIn')}
					</Link>
					<Link
						href={`/signup?next=${next}`}
						className={buttonVariants({ variant: 'secondary', size: 'lg' })}
					>
						{t('createAccount')}
					</Link>
				</div>
			</EntryFrame>
		);
	}

	if (phase.kind === 'invalid') {
		return (
			<EntryFrame
				title={t('invalidTitle')}
				headingId="consent-heading"
				description={t('invalidBody')}
				photo="sphinx"
				tall
			>
				<Link href="/login" className={buttonVariants({ variant: 'plate', size: 'lg' })}>
					{t('toApp')}
				</Link>
			</EntryFrame>
		);
	}

	if (phase.kind === 'error') {
		return (
			<EntryFrame title={t('title')} headingId="consent-heading" photo="sphinx" tall>
				<ErrorBox>{t('checkFailed')}</ErrorBox>
				<Button type="button" variant="plate" size="lg" onClick={retry}>
					{t('recheck')}
				</Button>
			</EntryFrame>
		);
	}

	if (phase.kind === 'loading' || phase.kind === 'returning') {
		const label = phase.kind === 'loading' ? t('checking') : t('returning');
		return (
			<EntryFrame title={t('title')} headingId="consent-heading" photo="sphinx" tall>
				<output aria-live="polite" aria-label={label} className="flex flex-col gap-2.5">
					<Skeleton className="h-13 w-full rounded-full" />
					<Skeleton className="h-13 w-full rounded-full" />
					<span className="sr-only">{label}</span>
				</output>
			</EntryFrame>
		);
	}

	const client = phase.clientName ?? t('unnamedClient');
	const busy = decision !== null;
	return (
		<EntryFrame
			title={t('consentTitle', { client })}
			headingId="consent-heading"
			description={phase.clientHost ? t('from', { host: phase.clientHost }) : undefined}
			photo="sphinx"
			tall
		>
			<div className="flex flex-col gap-3 text-body text-pretty [overflow-wrap:anywhere]">
				<p>{t('consentBody', { email: phase.email })}</p>
				<p className="text-muted-foreground">{t('limits')}</p>
			</div>
			{decideFailed && <ErrorBox>{t('decideFailed')}</ErrorBox>}
			<div className="flex flex-col gap-2.5">
				<Button
					type="button"
					variant="plate"
					size="lg"
					disabled={busy}
					onClick={() => void decide(true)}
				>
					{decision === 'approve' && <Spinner aria-hidden />}
					{decision === 'approve' ? t('approving') : t('approve')}
				</Button>
				<Button
					type="button"
					variant="secondary"
					size="lg"
					disabled={busy}
					onClick={() => void decide(false)}
				>
					{decision === 'deny' && <Spinner aria-hidden />}
					{decision === 'deny' ? t('denying') : t('deny')}
				</Button>
			</div>
		</EntryFrame>
	);
}
