'use client';

import Link from 'next/link';
import { useLocale, useTranslations } from 'next-intl';
import type { MouseEvent } from 'react';
import { buttonVariants } from '@/components/ui/button';
import { CloseIcon } from '@/components/ui/icons';
import { MemberAvatar } from '@/components/wg/MemberAvatar';
import { useWg } from '@/components/wg/WgContextProvider';
import { listFormat } from '@/shared/i18n/intl';
import type { Locale } from '@/shared/i18n/locale';
import { cn } from '@/shared/lib/cn';
import { stepsBackFromChat } from '../chat-return';

const MAX_AVATARS = 3;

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
		<header className="relative z-2 shrink-0 bg-background">
			{/* Runs up behind the clock. Safari tints that area in the colour of what is fixed there. */}
			<span
				aria-hidden
				className="fixed inset-x-0 top-0 z-1 mx-auto h-[max(0.375rem,env(safe-area-inset-top,0px))] max-w-(--app-frame-width) bg-background"
			/>
			<div className="@container">
				<div className="flex min-h-15 items-center gap-3 px-4 py-1.5">
					{/* With very large text the names need the room. */}
					<span className="flex shrink-0 @max-[16rem]:hidden" aria-hidden>
						{shown.map((member) => (
							<MemberAvatar
								key={member.name}
								name={member.name}
								size={32}
								className="ring-2 ring-background not-first:-ms-[9px]"
							/>
						))}
					</span>
					<div className="min-w-0 flex-1">
						<h1 className="truncate text-[1.1875rem] leading-6 font-bold tracking-[-0.02em]">
							{t('title')}
						</h1>
						<p className="truncate text-xs text-muted-foreground">
							{others.length > 0
								? listFormat(locale).format([...others.map((member) => member.name), t('you')])
								: t('alone')}
						</p>
					</div>
					<Link
						href={`${baseHref}/pinboard`}
						onClick={close}
						aria-label={t('close')}
						className={cn(
							buttonVariants({ variant: 'secondary', size: 'icon' }),
							'size-[44px] shrink-0',
						)}
					>
						<CloseIcon aria-hidden className="size-[24px]" />
					</Link>
				</div>
			</div>
		</header>
	);
}
