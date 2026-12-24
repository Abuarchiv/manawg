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

const MAX_AVATARS = 4;
const GLASS =
	'glass flex min-h-[48px] items-center rounded-full outline-none focus-visible:ring-3 focus-visible:ring-ring motion-safe:transition-transform motion-safe:active:scale-[0.96]';

/** Who one is talking to, and the way back to where one came from. */
export function ChatHeader() {
	const t = useTranslations('chat.page');
	const locale = useLocale() as Locale;
	const { wg, members, identity } = useWg();
	const active = members.filter((member) => member.active);
	const others = active.filter((member) => member.id !== identity.memberId);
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
			<div className="relative flex items-center gap-2 bg-linear-to-b from-(--ground) from-30% to-transparent px-3 pt-2 pb-4 *:pointer-events-auto">
				<Link
					href={baseHref}
					onClick={close}
					aria-label={t('close')}
					className={cn(GLASS, 'w-[48px] shrink-0 justify-center')}
				>
					<ChevronLeftIcon aria-hidden className="-ms-0.5 size-[24px]" />
				</Link>
				<Link
					href={`${baseHref}/settings`}
					aria-describedby="chat-people"
					className={cn(GLASS, 'min-w-0 gap-2.5 py-1 ps-2 pe-4')}
				>
					{/* The picture of the group: everybody's colour. */}
					<span className="flex w-[36px] shrink-0 flex-wrap justify-center gap-[2px] @max-[21rem]:hidden">
						{active.slice(0, MAX_AVATARS).map((member) => (
							<MemberAvatar key={member.id} name={member.name} size={17} />
						))}
					</span>
					<span className="min-w-0 @max-[21rem]:ps-2">
						<h1 className="truncate text-base leading-5 font-bold">{t('title')}</h1>
						<span id="chat-people" className="block truncate text-xs leading-4 text-foreground/75">
							{others.length > 0
								? listFormat(locale).format([...others.map((member) => member.name), t('you')])
								: t('alone')}
						</span>
					</span>
				</Link>
			</div>
		</header>
	);
}
