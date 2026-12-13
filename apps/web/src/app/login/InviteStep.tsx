'use client';

import { AlertTriangle, ArrowRight, Check, Copy, MessageCircle, Share2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import { ErrorBox } from '@/components/app/ErrorBox';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Spinner } from '@/components/ui/spinner';
import {
	type CreatedInvite,
	canShareNatively,
	createInvite,
	inviteShareMessage,
	shareInvite,
} from '@/components/wg/invite-share';
import { copyText } from '@/core/utils/clipboard';
import { INVITE_VALID_DAYS } from '@/core/utils/invite-token';
import { useMessage } from '@/shared/i18n/message';
import posthog from '@/shared/lib/analytics';
import { cn } from '@/shared/lib/cn';

const SHARE_RESET_MS = 1500;

type ShareState = 'idle' | 'copied' | 'linkCopied' | 'shared' | 'failed';

/** How the creator handed the link on: share sheet, clipboard (also the sheet's fallback), WhatsApp. */
type ShareMethod = 'share' | 'copy' | 'whatsapp';

interface InviteStepProps {
	code: string;
	wgName: string;
	memberId: string;
	onSkip: () => void;
}

export function InviteStep({ code, wgName, memberId, onSkip }: InviteStepProps) {
	const render = useMessage();
	const t = useTranslations('entry.share');
	const tCommon = useTranslations('common');
	const [invite, setInvite] = useState<CreatedInvite | null>(null);
	const [loadError, setLoadError] = useState<string | null>(null);
	const [attempt, setAttempt] = useState(0);
	const [state, setState] = useState<ShareState>('idle');
	const [sharing, setSharing] = useState(false);
	const [shared, setShared] = useState(false);
	// Unknown until mounted: the first paint offers WhatsApp, a share sheet replaces it after.
	const [nativeShare, setNativeShare] = useState(false);
	const timerRef = useRef<number | null>(null);
	const sharingRef = useRef(false);
	const sharedRef = useRef(false);
	// Visually hidden live region so screen readers announce share state changes
	// without re-reading the entire button label each time.
	const liveId = 'share-status-live';

	// biome-ignore lint/correctness/useExhaustiveDependencies: `attempt` re-runs the request after an error; code and member never change in this step.
	useEffect(() => {
		let active = true;
		setLoadError(null);
		void createInvite(code, memberId).then((result) => {
			if (!active) return;
			if (!result.ok) {
				setLoadError(render(result.message));
				return;
			}
			setInvite(result.invite);
			// One link per step: a retry only follows a failed request, so this runs once.
			posthog.capture('invite_step_shown');
		});
		return () => {
			active = false;
		};
	}, [attempt]);

	useEffect(() => setNativeShare(canShareNatively()), []);

	useEffect(
		() => () => {
			if (timerRef.current) window.clearTimeout(timerRef.current);
		},
		[],
	);

	function flash(next: ShareState): void {
		setState(next);
		if (timerRef.current) window.clearTimeout(timerRef.current);
		timerRef.current = null;
		// Errors stay until the next action overwrites them.
		if (next === 'failed') return;
		timerRef.current = window.setTimeout(() => setState('idle'), SHARE_RESET_MS);
	}

	async function run(action: () => Promise<void>): Promise<void> {
		if (sharingRef.current) return;
		sharingRef.current = true;
		setSharing(true);
		try {
			await action();
		} finally {
			sharingRef.current = false;
			setSharing(false);
		}
	}

	/** Only a link that left the step counts: a cancelled share sheet or a failed copy sends nothing. */
	function reportShared(method: ShareMethod): void {
		sharedRef.current = true;
		setShared(true);
		posthog.capture('invite_step_shared', { method });
	}

	const onShare = () =>
		run(async () => {
			if (!invite) return;
			const outcome = await shareInvite(render(inviteShareMessage(wgName, invite.url)));
			if (outcome === 'cancelled') setState('idle');
			else flash(outcome);
			if (outcome === 'shared') reportShared('share');
			if (outcome === 'copied') reportShared('copy');
		});

	const onCopyLink = () =>
		run(async () => {
			if (!invite) return;
			const copied = await copyText(invite.url);
			flash(copied ? 'linkCopied' : 'failed');
			if (copied) reportShared('copy');
		});

	const onToFlat = () => {
		if (!sharedRef.current) posthog.capture('invite_step_skipped');
		onSkip();
	};

	const message = invite ? render(inviteShareMessage(wgName, invite.url)) : null;
	const whatsappHref = message ? `https://wa.me/?text=${encodeURIComponent(message)}` : undefined;
	const ready = invite !== null && !sharing;
	// Before a share, sending is the main action; after one, going to the flat is.
	const sendVariant = shared ? 'outline' : 'default';

	const shareLabel = sharing
		? t('sharing')
		: state === 'shared'
			? t('shared')
			: state === 'copied'
				? t('copied')
				: state === 'failed'
					? t('retry')
					: t('inviteFlatmates');

	return (
		<div className="flex flex-col gap-5">
			{/* Visually hidden live region for share status announcements */}
			<span id={liveId} aria-live="polite" aria-atomic="true" className="sr-only">
				{state === 'shared'
					? t('liveShared')
					: state === 'copied'
						? t('liveCopied')
						: state === 'linkCopied'
							? t('liveLinkCopied')
							: state === 'failed'
								? t('liveFailed')
								: ''}
			</span>

			<Card>
				<CardHeader className="items-center text-center">
					<div className="mx-auto flex size-10 items-center justify-center rounded-lg bg-muted text-foreground">
						<Check aria-hidden />
					</div>
					<CardTitle className="max-w-full break-words">{t('live', { wgName })}</CardTitle>
					<CardDescription>{t('why')}</CardDescription>
				</CardHeader>
				<CardContent className="flex flex-col gap-3">
					{loadError ? (
						<div className="flex w-full flex-col gap-2">
							<ErrorBox>{loadError}</ErrorBox>
							<Button type="button" variant="outline" onClick={() => setAttempt((n) => n + 1)}>
								{t('tryAgain')}
							</Button>
						</div>
					) : (
						<>
							{message && (
								<figure className="flex flex-col gap-1">
									<figcaption className="text-muted-foreground text-xs">
										{t('previewLabel')}
									</figcaption>
									<blockquote className="whitespace-pre-line rounded-lg border bg-muted/50 p-3 text-sm [overflow-wrap:anywhere]">
										{message}
									</blockquote>
								</figure>
							)}
							{nativeShare ? (
								<Button
									type="button"
									variant={sendVariant}
									size="lg"
									onClick={() => void onShare()}
									disabled={!ready}
									aria-label={shareLabel}
									aria-describedby={liveId}
									className="min-h-12 w-full"
								>
									{state === 'shared' || state === 'copied' ? (
										<Check data-icon="inline-start" aria-hidden />
									) : state === 'failed' ? (
										<AlertTriangle data-icon="inline-start" aria-hidden />
									) : (
										<Share2 data-icon="inline-start" aria-hidden />
									)}
									<span aria-hidden="true">{shareLabel}</span>
								</Button>
							) : (
								<a
									href={whatsappHref}
									target="_blank"
									rel="noopener noreferrer"
									aria-label={tCommon('opensInNewTab', { label: t('whatsapp') })}
									aria-disabled={!ready}
									tabIndex={ready ? undefined : -1}
									onClick={(event) => {
										if (ready) reportShared('whatsapp');
										else event.preventDefault();
									}}
									className={cn(
										buttonVariants({ variant: sendVariant, size: 'lg' }),
										'min-h-12 w-full',
										!ready && 'pointer-events-none opacity-60',
									)}
								>
									<MessageCircle data-icon="inline-start" aria-hidden />
									{t('whatsapp')}
								</a>
							)}
							<Button
								type="button"
								variant="ghost"
								size="sm"
								onClick={() => void onCopyLink()}
								disabled={!ready}
								aria-label={t('copyLink')}
								className="w-full justify-between gap-3 text-left text-muted-foreground"
							>
								<span className="min-w-0 truncate text-xs">{invite?.url ?? t('creatingLink')}</span>
								{invite ? (
									state === 'linkCopied' ? (
										<Check aria-hidden />
									) : (
										<Copy aria-hidden />
									)
								) : (
									<Spinner aria-hidden />
								)}
							</Button>
						</>
					)}
					<p className="text-center text-muted-foreground text-xs">
						{t('validity', { days: INVITE_VALID_DAYS })}
					</p>
					<div className="flex min-h-6 items-center justify-center">
						{state === 'linkCopied' && <Badge variant="secondary">{t('linkCopied')}</Badge>}
						{state === 'failed' && (
							<Badge variant="destructive" className="h-auto whitespace-normal text-center">
								{t('failedBadge')}
							</Badge>
						)}
					</div>
				</CardContent>
			</Card>

			{shared ? (
				<Button
					type="button"
					variant="default"
					size="lg"
					onClick={onToFlat}
					disabled={sharing}
					className="min-h-12 w-full"
				>
					<ArrowRight data-icon="inline-start" aria-hidden />
					{t('toFlat')}
				</Button>
			) : (
				<Button
					type="button"
					variant="ghost"
					onClick={onToFlat}
					disabled={sharing}
					className="w-full"
				>
					{t('inviteLater')}
				</Button>
			)}
		</div>
	);
}
