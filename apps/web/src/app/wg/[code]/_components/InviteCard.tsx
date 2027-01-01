'use client';

import { useLocale, useTranslations } from 'next-intl';
import { Button, buttonVariants } from '@/components/ui/button';
import { ChatIcon, CheckIcon, CopyIcon, ShareIcon } from '@/components/ui/icons';
import { Spinner } from '@/components/ui/spinner';
import { InviteQrButton } from '@/components/wg/InviteQrButton';
import {
	canShareNatively,
	inviteShareMessage,
	whatsappShareUrl,
} from '@/components/wg/invite-share';
import { useCurrentInviteShare } from '@/components/wg/use-current-invite-share';
import { useWg } from '@/components/wg/WgContextProvider';
import type { Locale } from '@/shared/i18n/locale';
import { useMessage } from '@/shared/i18n/message';
import { cn } from '@/shared/lib/cn';
import { dayLabel } from './day-label';

/**
 * The invitation of a WG with one member. Its main action sends the message in one tap: the share
 * sheet where the device has one, WhatsApp otherwise. Copying the link sits below in both cases.
 */
export function InviteCard({ onLater }: { onLater: () => void }) {
	const t = useTranslations('home.inviteCard');
	const tShare = useTranslations('entry.share');
	const tCommon = useTranslations('common');
	const locale = useLocale() as Locale;
	const render = useMessage();
	const { wg } = useWg();
	const { state, shared, sharedAt, sharing, copying, share, copyLink, openWhatsApp, retry } =
		useCurrentInviteShare('card');

	if (state.status === 'failed') {
		return (
			<div className="flex flex-wrap items-center justify-between gap-2">
				<p className="font-medium text-sm">{render(state.message)}</p>
				<Button type="button" variant="outline" size="sm" onClick={retry}>
					{t('retry')}
				</Button>
			</div>
		);
	}

	const invite = state.status === 'ready' ? state.invite : null;
	const ready = invite !== null && !sharing;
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
						<CheckIcon data-icon="inline-start" aria-hidden />
					) : (
						<ShareIcon data-icon="inline-start" aria-hidden />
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
					<ChatIcon data-icon="inline-start" aria-hidden />
					{tShare('whatsapp')}
				</a>
			)}
			<div className="-mx-2 flex flex-wrap items-center justify-between gap-1">
				<Button
					type="button"
					variant="ghost"
					className="px-2"
					disabled={!ready}
					aria-label={tShare('copyLink')}
					onClick={() => void copyLink()}
				>
					{!invite || copying ? (
						<Spinner data-icon="inline-start" aria-hidden />
					) : shared === 'copied' ? (
						<CheckIcon data-icon="inline-start" aria-hidden />
					) : (
						<CopyIcon data-icon="inline-start" aria-hidden />
					)}
					{tShare(invite ? 'copyLinkShort' : 'creatingLink')}
				</Button>
				<InviteQrButton url={invite?.url} variant="ghost" className="px-2" />
				<Button variant="ghost" className="px-2" onClick={onLater}>
					{t('later')}
				</Button>
			</div>
			{/* One line for both, so that nothing moves under the thumb when the link is copied. */}
			<div className="min-h-[1lh] font-medium text-meta">
				<output className={cn(shared === 'failed' && 'text-destructive-text')}>
					{shared ? t(shared) : ''}
				</output>
				{!shared && invite && (
					<p className="font-normal text-muted-foreground">
						{sharedAt
							? t('sharedOn', { date: dayLabel(sharedAt, locale, wg.timeZone) })
							: t('validUntil', { date: dayLabel(invite.expiresAt, locale, wg.timeZone) })}
					</p>
				)}
			</div>
			{/* Nobody types an address like this one; it is there to be read out. */}
			{invite && (
				<p data-invite-card-link className="sr-only">
					{invite.url}
				</p>
			)}
		</div>
	);
}
