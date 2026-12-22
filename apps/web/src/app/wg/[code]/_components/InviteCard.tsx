'use client';

import { Check, Copy, MessageCircle, Share2 } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { Button, buttonVariants } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import {
	canShareNatively,
	inviteShareMessage,
	whatsappShareUrl,
} from '@/components/wg/invite-share';
import { useCurrentInviteShare } from '@/components/wg/use-current-invite-share';
import { useWg } from '@/components/wg/WgContextProvider';
import { dateTimeFormat } from '@/shared/i18n/intl';
import { useMessage } from '@/shared/i18n/message';
import { cn } from '@/shared/lib/cn';

/**
 * The invitation of a WG with one member. Its main action sends the message in one tap: the share
 * sheet where the device has one, WhatsApp otherwise. Copying the link sits below in both cases.
 */
export function InviteCard({ onLater }: { onLater: () => void }) {
	const t = useTranslations('home.inviteCard');
	const tShare = useTranslations('entry.share');
	const tCommon = useTranslations('common');
	const locale = useLocale();
	const render = useMessage();
	const { wg } = useWg();
	const { state, shared, sharing, copying, share, copyLink, openWhatsApp, retry } =
		useCurrentInviteShare('card');

	if (state.status === 'failed') {
		return (
			<div className="flex flex-wrap items-center justify-between gap-2">
				<p className="text-muted-foreground text-sm">{render(state.message)}</p>
				<Button type="button" variant="outline" size="sm" onClick={retry}>
					{t('retry')}
				</Button>
			</div>
		);
	}

	const invite = state.status === 'ready' ? state.invite : null;
	const ready = invite !== null && !sharing;
	const until = invite
		? dateTimeFormat(locale, { day: 'numeric', month: 'short', timeZone: 'Europe/Berlin' }).format(
				new Date(invite.expiresAt),
			)
		: '';

	return (
		<div className="flex flex-col gap-2" aria-busy={!invite}>
			{canShareNatively() ? (
				<Button
					type="button"
					size="lg"
					className="w-full"
					disabled={!ready}
					aria-label={t('shareLabel', { wgName: wg.name })}
					onClick={() => void share()}
				>
					{sharing && !copying ? (
						<Spinner data-icon="inline-start" aria-hidden />
					) : shared === 'shared' ? (
						<Check data-icon="inline-start" aria-hidden />
					) : (
						<Share2 data-icon="inline-start" aria-hidden />
					)}
					{t('share')}
				</Button>
			) : (
				<a
					href={
						invite
							? whatsappShareUrl(render(inviteShareMessage(wg.name, invite.url, invite.expiresAt)))
							: undefined
					}
					target="_blank"
					rel="noopener noreferrer"
					aria-label={tCommon('opensInNewTab', { label: tShare('whatsapp') })}
					aria-disabled={!ready}
					onClick={(event) => {
						if (!openWhatsApp()) event.preventDefault();
					}}
					className={cn(
						buttonVariants({ size: 'lg' }),
						'w-full',
						!ready && 'pointer-events-none opacity-60',
					)}
				>
					<MessageCircle data-icon="inline-start" aria-hidden />
					{tShare('whatsapp')}
				</a>
			)}
			<output
				aria-live="polite"
				className={cn(
					'text-meta font-medium',
					!shared && 'sr-only',
					shared === 'failed' && 'text-destructive-text',
				)}
			>
				{shared ? t(shared) : ''}
			</output>
			<Button
				type="button"
				variant="ghost"
				className="w-full justify-between gap-3 bg-foreground/8 text-left hover:bg-foreground/12"
				disabled={!ready}
				aria-label={tShare('copyLink')}
				onClick={() => void copyLink()}
			>
				{invite ? (
					<span data-invite-card-link className="min-w-0 truncate text-xs">
						{invite.url}
					</span>
				) : (
					<span className="text-xs">{tShare('creatingLink')}</span>
				)}
				{!invite || copying ? (
					<Spinner aria-hidden />
				) : shared === 'copied' ? (
					<Check aria-hidden />
				) : (
					<Copy aria-hidden />
				)}
			</Button>
			<div className="flex min-h-9 items-center justify-between gap-3">
				<p className="text-meta font-medium">{invite && t('validUntil', { date: until })}</p>
				<Button variant="ghost" size="sm" className="-mr-3" onClick={onLater}>
					{t('later')}
				</Button>
			</div>
		</div>
	);
}
