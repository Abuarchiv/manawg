'use client';

import { useLocale, useTranslations } from 'next-intl';
import { useRef, useState } from 'react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { InviteIcon, LinkOffIcon } from '@/components/ui/icons';
import { useToast } from '@/components/ui/Toast';
import { ThingPhoto } from '@/components/ui/thing';
import { MemberAvatar } from '@/components/wg/MemberAvatar';
import { SectionHead } from '@/components/wg/SectionHead';
import { inviteDate } from '@/components/wg/settings/InviteSheet';
import { RemoveMenu, Row, RowIcon } from '@/components/wg/settings/rows';
import {
	type InviteLink,
	type InviteList,
	inviteListUrl,
} from '@/components/wg/settings/use-invite-link';
import type { WgSummary } from '@/components/wg/WgContextProvider';
import type { SessionMember } from '@/core/auth/local-account';
import { useCachedFetch } from '@/core/hooks/use-cached-fetch';
import { apiFetch } from '@/core/infra/api-client';
import { INVITE_VALID_DAYS } from '@/core/utils/invite-token';
import { relativeTimeMessage } from '@/core/utils/time';
import type { Locale } from '@/shared/i18n/locale';
import { useMessage } from '@/shared/i18n/message';

const FIRST_ROWS = 3;

/** The key to the flat: make an invitation, see the active ones, revoke them. */
export function InvitesSection({
	wg,
	identity,
	link,
}: {
	wg: WgSummary;
	identity: SessionMember;
	link: InviteLink;
}) {
	const t = useTranslations('settings.invites');
	const locale = useLocale() as Locale;
	const render = useMessage();
	const now = Date.now();
	const toast = useToast();
	const listUrl = inviteListUrl(wg.shareCode);
	const {
		data,
		error: loadError,
		refresh,
	} = useCachedFetch<InviteList>(listUrl, { memberId: identity.memberId });
	const [revokingId, setRevokingId] = useState<string | null>(null);
	const [showAll, setShowAll] = useState(false);
	const busyRef = useRef(false);
	const section = useRef<HTMLElement>(null);
	const list = useRef<HTMLUListElement>(null);

	async function revoke(id: string): Promise<void> {
		if (busyRef.current) return;
		busyRef.current = true;
		setRevokingId(id);
		try {
			const res = await apiFetch<{ revoked: true }>(`${listUrl}/${encodeURIComponent(id)}`, {
				method: 'DELETE',
				memberId: identity.memberId,
			});
			if (!res.ok && res.status !== 404) {
				toast.error(t('revokeFailed'));
				return;
			}
			toast.success(t('revoked'));
			// The row goes away with its menu, with the last one the list too.
			section.current?.focus({ preventScroll: true });
			link.forget(id);
			void refresh({ afterMutation: true });
		} finally {
			busyRef.current = false;
			setRevokingId(null);
		}
	}

	const invites = data?.invites ?? [];
	const shown = showAll ? invites : invites.slice(0, FIRST_ROWS);

	return (
		<section
			ref={section}
			tabIndex={-1}
			id="invites"
			aria-labelledby="invites-title"
			className="flex flex-col gap-2 outline-none"
		>
			<div className="@container relative flex min-h-38 flex-col items-start justify-between gap-5 overflow-hidden rounded-3xl bg-secondary p-5">
				<ThingPhoto
					thing="keys"
					box={136}
					className="motion-safe:animate-story-thing thing-shadow absolute top-2 right-0 max-w-[50cqw] object-top @max-[12rem]:hidden"
					style={{ '--turn': '14deg' } as React.CSSProperties}
				/>
				<div className="relative grid gap-1 @min-[12rem]:max-w-[62%]">
					<SectionHead id="invites-title">{t('title')}</SectionHead>
					<p className="text-meta text-balance text-muted-foreground">
						{t('hint', { days: INVITE_VALID_DAYS })}
					</p>
				</div>
				<Button type="button" className="relative min-h-11" onClick={link.start}>
					<InviteIcon aria-hidden />
					{t('create')}
				</Button>
			</div>
			{loadError && (
				<Alert variant="destructive">
					<AlertDescription>{t('loadFailed')}</AlertDescription>
				</Alert>
			)}
			{invites.length > 0 && (
				<ul ref={list} tabIndex={-1} aria-label={t('listLabel')} className="outline-none">
					{shown.map((invite) => {
						const creator = {
							creator: invite.createdByName ? 'named' : 'former',
							name: invite.createdByName ?? '',
						};
						return (
							<li key={invite.id}>
								<Row
									lead={
										invite.createdByName ? (
											<MemberAvatar name={invite.createdByName} size={48} />
										) : (
											<RowIcon>
												<InviteIcon />
											</RowIcon>
										)
									}
									label={
										<>
											{t('createdBy', creator)}{' '}
											<span className="text-meta font-normal text-muted-foreground">
												{render(relativeTimeMessage(invite.createdAt, now, locale))}
											</span>
										</>
									}
									detail={t('usage', {
										date: inviteDate(invite.expiresAt, locale),
										used: String(invite.useCount),
										max: String(invite.maxUses),
									})}
								>
									<RemoveMenu
										label={t('actionsAria', creator)}
										action={t('revoke')}
										icon={LinkOffIcon}
										onSelect={() => void revoke(invite.id)}
										busy={revokingId === invite.id}
										disabled={revokingId !== null}
									/>
								</Row>
							</li>
						);
					})}
				</ul>
			)}
			{invites.length > shown.length && (
				<Button
					type="button"
					variant="secondary"
					className="min-h-11 self-start px-5"
					onClick={() => {
						setShowAll(true);
						list.current?.focus({ preventScroll: true });
					}}
				>
					{t('showAll', { count: String(invites.length) })}
				</Button>
			)}
		</section>
	);
}
