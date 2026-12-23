'use client';

import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import type { MouseEvent } from 'react';
import { ChevronLeftIcon } from '@/components/ui/icons';
import { MemberAvatar } from '@/components/wg/MemberAvatar';
import { useWg } from '@/components/wg/WgContextProvider';
import { listFormat } from '@/shared/i18n/intl';
import type { Locale } from '@/shared/i18n/locale';
import { cn } from '@/shared/lib/cn';
import { stepsBackFromChat } from '../chat-return';

const MAX_AVATARS = 3;
const ROUND =
	'glass flex h-[48px] shrink-0 items-center rounded-full outline-none focus-visible:ring-3 focus-visible:ring-ring motion-safe:transition-transform motion-safe:active:scale-[0.96]';

/** Who one is talking to, and the way back to where one came from. */
export function ChatHeader() {
	const t = useTranslations('chat.page');
	const locale = useLocale() as Locale;
	const { wg, members, identity } = useWg();
	const others = members.filter((member) => member.active && member.id !== identity.memberId);
	const shown = others.length > 0 ? others.slice(0, MAX_AVATARS) : [identity];
	const baseHref = `/wg/${encodeURIComponent(wg.shareCode)}`;

	function close(event: MouseEvent) {
		if (event.metaKey || event.ctrlKey || event.shiftKey) return;
		const steps = stepsBackFromChat(baseHref);
		if (steps === 0) return;
		event.preventDefault();
		window.history.go(-steps);
	}

	return (
		<header className="@container pointer-events-none absolute inset-x-0 top-0 z-2">
			{/* Runs up behind the clock. Safari tints that area in the colour of what is fixed there. */}
			<span
				aria-hidden
				className="fixed inset-x-0 top-0 z-1 mx-auto h-[max(0.375rem,env(safe-area-inset-top,0px))] max-w-(--app-frame-width) bg-(--ground)"
			/>
			<div className="relative grid grid-cols-[1fr_minmax(0,auto)_1fr] items-center gap-2 bg-linear-to-b from-(--ground) from-30% to-transparent px-3 pt-2 pb-4 *:pointer-events-auto">
				<Link
					href={`${baseHref}/pinboard`}
					onClick={close}
					aria-label={t('close')}
					className={cn(ROUND, 'w-[48px] justify-center justify-self-start')}
				>
					<ChevronLeftIcon aria-hidden className="-ms-0.5 size-[24px]" />
				</Link>
				<div className="glass flex min-h-[48px] min-w-0 flex-col justify-center rounded-[24px] px-4 py-1 text-center">
					<h1 className="truncate text-base leading-5 font-bold">{t('title')}</h1>
					<p className="truncate text-xs leading-4 text-foreground/75">
						{others.length > 0
							? listFormat(locale).format([...others.map((member) => member.name), t('you')])
							: t('alone')}
					</p>
				</div>
				{/* With very large text the names need the room. */}
				<Link
					href={`${baseHref}/settings`}
					aria-label={t('people')}
					className={cn(ROUND, 'justify-self-end px-2 @max-[16rem]:hidden')}
				>
					{shown.map((member) => (
						<MemberAvatar
							key={member.name}
							name={member.name}
							size={32}
							className="not-first:-ms-[8px]"
						/>
					))}
				</Link>
			</div>
		</header>
	);
}
