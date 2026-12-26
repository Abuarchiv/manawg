'use client';

import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import { ErrorBox } from '@/components/app/ErrorBox';
import { Button, buttonVariants } from '@/components/ui/button';
import { AlertIcon, ChatIcon, CheckIcon, CopyIcon, ShareIcon } from '@/components/ui/icons';
import { Skeleton } from '@/components/ui/skeleton';
import { Spinner } from '@/components/ui/spinner';
import { InviteQrButton } from '@/components/wg/InviteQrButton';
import {
	type CreatedInvite,
	canShareNatively,
	createInvite,
	inviteShareMessage,
	rememberInviteShared,
	shareInvite,
	whatsappShareUrl,
} from '@/components/wg/invite-share';
import { copyText } from '@/core/utils/clipboard';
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

/** The link as a messenger draws it: the preview card of /opengraph-image, then title and host. */
function LinkCard({ title, url }: { title: string; url: string }) {
	return (
		<span className="flex min-w-0 flex-col overflow-hidden rounded-2xl bg-black/15">
			{/* biome-ignore lint/performance/noImgElement: the card as the route draws it, at its own size. */}
			<img
				src="/opengraph-image"
				alt=""
				width={1200}
				height={630}
				className="aspect-[1200/630] w-full @max-[14rem]:hidden"
			/>
			<span className="flex min-w-0 flex-col p-2.5">
				<b className="line-clamp-2 text-body leading-tight font-bold [overflow-wrap:anywhere]">
					{title}
				</b>
				<span className="truncate text-meta">{new URL(url).host}</span>
			</span>
		</span>
	);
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

	function markShared(): void {
		sharedRef.current = true;
		setShared(true);
		rememberInviteShared(memberId);
	}

	/** Only a link that left the step counts: a cancelled share sheet or a failed copy sends nothing. */
	function reportShared(method: ShareMethod): void {
		markShared();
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
	const whatsappHref = message ? whatsappShareUrl(message) : undefined;
	const ready = invite !== null && !sharing;
	// Before a share, sending is the main action; after one, going to the flat is.
	const sendVariant = shared ? 'outline' : 'plate';

	const shareLabel = sharing
		? t('sharing')
		: state === 'shared'
			? t('shared')
			: state === 'copied'
				? t('copied')
				: state === 'failed'
					? t('retry')
					: t('inviteFlatmates');

	const shareIcon =
		state === 'shared' || state === 'copied' ? (
			<CheckIcon data-icon="inline-start" aria-hidden />
		) : state === 'failed' ? (
			<AlertIcon data-icon="inline-start" aria-hidden />
		) : (
			<ShareIcon data-icon="inline-start" aria-hidden />
		);

	return (
		<div className="flex flex-1 flex-col gap-6">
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

			{loadError ? (
				<div className="flex flex-col gap-2.5">
					<ErrorBox>{loadError}</ErrorBox>
					<Button type="button" variant="secondary" onClick={() => setAttempt((n) => n + 1)}>
						{t('tryAgain')}
					</Button>
				</div>
			) : (
				<>
					{/* On a short screen the buttons come first, so both are in sight. */}
					<figure className="flex flex-col gap-2 [@media(max-height:43rem)]:order-last">
						<figcaption className="text-meta text-muted-foreground">{t('previewLabel')}</figcaption>
						{message && invite ? (
							<blockquote className="@container ml-auto flex w-full max-w-[19rem] flex-col gap-2 rounded-3xl rounded-br-md bg-brand p-2 pb-3 text-on-brand motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-3 motion-safe:duration-300">
								<LinkCard title={wgName} url={invite.url} />
								<p className="line-clamp-6 px-2 text-meta whitespace-pre-line">
									{message.replace(`: ${invite.url}`, '')}
								</p>
							</blockquote>
						) : (
							<Skeleton className="ml-auto h-40 w-full max-w-[19rem] rounded-3xl rounded-br-md" />
						)}
					</figure>
					<div className="flex flex-col gap-2.5">
						{nativeShare ? (
							<Button
								type="button"
								variant={sendVariant}
								size="lg"
								onClick={() => void onShare()}
								disabled={!ready}
								aria-label={shareLabel}
								aria-describedby={liveId}
							>
								{shareIcon}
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
									!ready && 'pointer-events-none opacity-60',
								)}
							>
								<ChatIcon data-icon="inline-start" aria-hidden />
								{t('whatsapp')}
							</a>
						)}
						<div className="flex flex-wrap gap-2.5">
							<Button
								type="button"
								variant="secondary"
								size="lg"
								className="grow"
								onClick={() => void onCopyLink()}
								disabled={!ready}
								aria-label={t('copyLink')}
							>
								{!invite ? (
									<Spinner data-icon="inline-start" aria-hidden />
								) : state === 'linkCopied' ? (
									<CheckIcon data-icon="inline-start" aria-hidden />
								) : (
									<CopyIcon data-icon="inline-start" aria-hidden />
								)}
								{invite
									? t(state === 'linkCopied' ? 'linkCopied' : 'copyLinkShort')
									: t('creatingLink')}
							</Button>
							<InviteQrButton
								url={invite?.url}
								variant="secondary"
								size="lg"
								className="grow"
								onShown={markShared}
							/>
						</div>
						{state === 'failed' && (
							<p className="text-center text-meta text-destructive-text">{t('failedBadge')}</p>
						)}
					</div>
				</>
			)}

			<Button
				type="button"
				variant={shared ? 'plate' : 'quiet'}
				size={shared ? 'lg' : 'default'}
				onClick={onToFlat}
				disabled={sharing}
				className="mt-auto"
			>
				{shared ? t('toFlat') : t('inviteLater')}
			</Button>
		</div>
	);
}
