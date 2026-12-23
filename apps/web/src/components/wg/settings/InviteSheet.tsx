'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';
import QRCode from 'react-qr-code';
import { Button } from '@/components/ui/button';
import { Drawer, DrawerContent, DrawerFooter } from '@/components/ui/drawer';
import { CheckIcon, CopyIcon, ShareIcon } from '@/components/ui/icons';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/components/ui/Toast';
import { ThingPhoto } from '@/components/ui/thing';
import { InviteByMailForm } from '@/components/wg/InviteByMailForm';
import { type CreatedInvite, inviteShareMessage, shareInvite } from '@/components/wg/invite-share';
import { MemberAvatar } from '@/components/wg/MemberAvatar';
import { SheetBar } from '@/components/wg/SheetBar';
import {
	type InviteLink,
	type InviteList,
	inviteListUrl,
} from '@/components/wg/settings/use-invite-link';
import { useWg } from '@/components/wg/WgContextProvider';
import { useCachedFetch } from '@/core/hooks/use-cached-fetch';
import { copyText } from '@/core/utils/clipboard';
import { dateTimeFormat } from '@/shared/i18n/intl';
import type { Locale } from '@/shared/i18n/locale';
import { useMessage } from '@/shared/i18n/message';

const QR_SIZE = 156;
const MAX_FACES = 5;

export function inviteDate(expiresAt: string, locale: Locale): string {
	return dateTimeFormat(locale, {
		day: 'numeric',
		month: 'long',
		timeZone: 'Europe/Berlin',
	}).format(new Date(expiresAt));
}

export function InviteSheet({ link }: { link: InviteLink }) {
	return (
		<Drawer open={link.open} onOpenChange={link.setOpen}>
			<DrawerContent>
				<InviteTicket link={link} />
			</DrawerContent>
		</Drawer>
	);
}

/**
 * The invitation as a ticket to the flat: who lives there, the code to scan and the link. What still
 * loads holds its place, so the sheet does not move under someone who already types an address.
 */
function InviteTicket({ link }: { link: InviteLink }) {
	const t = useTranslations('settings.invites');
	const locale = useLocale();
	const render = useMessage();
	const toast = useToast();
	const { wg, identity, members } = useWg();
	const { data, error: listError } = useCachedFetch<InviteList>(inviteListUrl(wg.shareCode), {
		memberId: identity.memberId,
	});
	const { invite, error } = link;
	const [copiedId, setCopiedId] = useState<string | null>(null);
	const copied = copiedId !== null && copiedId === invite?.id;
	const flatmates = members.filter((member) => member.active);

	async function share({ url, expiresAt }: CreatedInvite): Promise<void> {
		const outcome = await shareInvite(render(inviteShareMessage(wg.name, url, expiresAt)));
		if (outcome === 'copied') toast.success(t('shared'));
		if (outcome === 'failed') toast.error(t('shareFailed'));
	}

	async function copy({ id, url }: CreatedInvite): Promise<void> {
		if (await copyText(url)) {
			setCopiedId(id);
			toast.success(t('copied'));
		} else toast.error(t('copyFailed'));
	}

	async function renew(): Promise<void> {
		if (await link.create()) toast.success(t('renewed'));
	}

	return (
		<>
			<SheetBar title={t('newLink')} />
			<div className="flex min-h-0 flex-col gap-5 overflow-y-auto px-5 pt-6 pb-5">
				<div className="@container relative shrink-0 rounded-4xl bg-yellow text-on-yellow">
					<ThingPhoto
						thing="keys"
						box={150}
						className="motion-safe:animate-story-thing thing-shadow absolute -top-6 -right-2 @max-[14rem]:hidden"
						style={{ '--turn': '14deg' } as React.CSSProperties}
					/>
					<div className="flex min-h-28 flex-col justify-between gap-4 p-5 pr-[88px] @max-[14rem]:pr-5">
						<p className="text-[clamp(min(1.0625rem,12cqw),7cqw,1.5rem)] font-extrabold text-balance hyphens-auto [overflow-wrap:anywhere]">
							{wg.name}
						</p>
						<div aria-hidden className="flex">
							{flatmates.slice(0, MAX_FACES).map((member) => (
								<MemberAvatar
									key={member.id}
									name={member.name}
									size={36}
									className="-ml-2 border-2 border-yellow first:ml-0"
								/>
							))}
						</div>
					</div>
					{/* Perforation between the two parts of the ticket. */}
					<div
						aria-hidden
						className="relative mx-5 border-t-2 border-dashed border-on-yellow/30 before:absolute before:-top-3 before:-left-8 before:size-6 before:rounded-full before:bg-popover after:absolute after:-top-3 after:-right-8 after:size-6 after:rounded-full after:bg-popover"
					/>
					<div className="flex flex-col items-center gap-3 p-5">
						{invite ? (
							<>
								<div
									key={invite.id}
									role="img"
									aria-label={t('qrAlt')}
									className="rounded-2xl bg-white p-3 motion-safe:animate-in motion-safe:zoom-in-90 motion-safe:duration-300"
								>
									<QRCode value={invite.url} size={QR_SIZE} level="M" />
								</div>
								<p className="text-center text-meta font-medium">
									{t('validUntil', { date: inviteDate(invite.expiresAt, locale) })}
								</p>
							</>
						) : error ? (
							<div
								role="alert"
								className="flex min-h-40 flex-col items-center justify-center gap-4 text-center"
							>
								<p className="text-body font-semibold text-balance">{render(error)}</p>
								<Button
									type="button"
									className="min-h-11 bg-on-yellow px-5 text-yellow hover:bg-on-yellow active:bg-on-yellow"
									onClick={(event) => {
										// The button gives way to the loading code; the focus stays in the sheet.
										event.currentTarget.closest<HTMLElement>('[role="dialog"]')?.focus();
										void link.create();
									}}
								>
									{t('retry')}
								</Button>
							</div>
						) : (
							<>
								<Skeleton
									className="rounded-2xl bg-on-yellow/10"
									style={{ width: QR_SIZE + 24, height: QR_SIZE + 24 }}
								/>
								<Skeleton className="my-0.5 h-3.5 w-28 bg-on-yellow/10" />
							</>
						)}
					</div>
				</div>

				{!invite && !error && (
					<div className="-mb-2 grid gap-1">
						<Skeleton className="h-15 rounded-3xl" />
						<Skeleton className="mx-5 my-3.5 h-4 w-36" />
					</div>
				)}
				{invite && (
					<div className="-mb-2 grid justify-items-start gap-1">
						<button
							type="button"
							aria-label={t('copyAria')}
							onClick={() => void copy(invite)}
							className="flex min-h-15 w-full items-center gap-3 rounded-3xl bg-secondary py-2.5 pr-3 pl-5 text-left outline-none transition-transform duration-150 focus-visible:ring-3 focus-visible:ring-ring motion-safe:active:scale-[0.98]"
						>
							<span className="line-clamp-2 min-w-0 flex-1 text-meta break-all">
								{invite.url.replace(/^https?:\/\//, '')}
							</span>
							<span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-background">
								{copied ? (
									<CheckIcon className="motion-safe:animate-story-check size-5" aria-hidden />
								) : (
									<CopyIcon className="size-5" aria-hidden />
								)}
							</span>
						</button>
						<Button
							type="button"
							variant="ghost"
							className="min-h-11 px-5 text-meta text-muted-foreground"
							onClick={() => void renew()}
						>
							{t('renew')}
						</Button>
						{error && (
							<p role="alert" className="px-5 pb-2 text-meta text-destructive-text">
								{render(error)}
							</p>
						)}
					</div>
				)}

				{!data && !listError && <Skeleton className="mb-11 h-16 shrink-0 rounded-3xl" />}
				{data?.mailConfigured && (
					<InviteByMailForm
						shareCode={wg.shareCode}
						memberId={identity.memberId}
						onSent={() => void link.refreshList()}
					/>
				)}
			</div>
			<DrawerFooter className="pt-1 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
				<Button
					type="button"
					size="lg"
					className="w-full"
					disabled={!invite}
					onClick={() => invite && void share(invite)}
				>
					<ShareIcon aria-hidden />
					{t('share')}
				</Button>
			</DrawerFooter>
		</>
	);
}
